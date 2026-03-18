// ============================================================
// TradeMind — Risk Engine
// shared/riskEngine.js
//
// Reusable, pure-function risk calculation module.
// Used by: Express API routes + React frontend (copy/import).
// ============================================================

/**
 * Resolve all account limits to absolute $ values.
 * Supports both percentage-based and fixed-dollar configs.
 */
function calcAccountLimits(account) {
  const capital = parseFloat(account.capital)
  const balance = parseFloat(account.current_balance ?? account.currentBalance ?? capital)
  const isPercent = account.is_percent ?? account.isPercent ?? true

  const dl   = parseFloat(account.daily_loss_limit  ?? account.dailyLossLimit)
  const mdd  = parseFloat(account.max_drawdown       ?? account.maxDrawdown)
  const rpt  = parseFloat(account.risk_per_trade     ?? account.riskPerTrade)
  const pt   = parseFloat(account.profit_target      ?? account.profitTarget)

  if (isPercent) {
    return {
      dailyLossLimit:  capital  * dl  / 100,
      maxDrawdownLimit: capital * mdd / 100,
      riskPerTrade:    balance  * rpt / 100,
      profitTarget:    capital  * pt  / 100,
    }
  }
  return {
    dailyLossLimit:  dl,
    maxDrawdownLimit: mdd,
    riskPerTrade:    rpt,
    profitTarget:    pt,
  }
}

/**
 * Full risk state snapshot for an account.
 * @param {Object} account  - funded_accounts row
 * @param {Array}  trades   - all trades for this account
 * @returns {Object}        - complete risk dashboard data
 */
function calcRiskState(account, trades = []) {
  const limits  = calcAccountLimits(account)
  const capital = parseFloat(account.capital)
  const balance = parseFloat(account.current_balance ?? account.currentBalance ?? capital)

  const today = new Date().toISOString().split('T')[0]
  const todaysTrades = trades.filter(t => {
    const d = t.trade_date ?? t.date ?? ''
    return String(d).startsWith(today)
  })

  const dailyLossUsed = Math.abs(
    todaysTrades
      .filter(t => parseFloat(t.pnl ?? 0) < 0)
      .reduce((s, t) => s + parseFloat(t.pnl ?? 0), 0)
  )

  const currentDrawdown  = Math.max(0, capital - balance)
  const currentProfit    = Math.max(0, balance - capital)
  const remainingDailyLoss = Math.max(0, limits.dailyLossLimit  - dailyLossUsed)
  const remainingDrawdown  = Math.max(0, limits.maxDrawdownLimit - currentDrawdown)

  const dailyLossPct  = limits.dailyLossLimit   > 0 ? (dailyLossUsed   / limits.dailyLossLimit)   * 100 : 0
  const drawdownPct   = limits.maxDrawdownLimit  > 0 ? (currentDrawdown / limits.maxDrawdownLimit)  * 100 : 0
  const profitPct     = limits.profitTarget      > 0 ? (currentProfit   / limits.profitTarget)      * 100 : 0

  return {
    capital, balance, limits,
    dailyLossUsed:      round2(dailyLossUsed),
    remainingDailyLoss: round2(remainingDailyLoss),
    dailyLossPct:       round2(dailyLossPct),
    currentDrawdown:    round2(currentDrawdown),
    remainingDrawdown:  round2(remainingDrawdown),
    drawdownPct:        round2(drawdownPct),
    currentProfit:      round2(currentProfit),
    profitPct:          Math.min(100, round2(profitPct)),
  }
}

/**
 * Calculate PnL for a single trade.
 */
function calcTradePnl(direction, entryPrice, exitPrice, positionSize) {
  const entry = parseFloat(entryPrice)
  const exit  = parseFloat(exitPrice)
  const size  = parseFloat(positionSize)
  if ([entry, exit, size].some(isNaN)) return null
  return direction === 'LONG'
    ? round2((exit - entry) * size)
    : round2((entry - exit) * size)
}

/**
 * Calculate Risk:Reward ratio.
 * Uses actual exit if provided, otherwise planned TP.
 */
function calcRiskReward(direction, entryPrice, exitPriceOrNull, stopLoss, takeProfitOrNull) {
  const entry = parseFloat(entryPrice)
  const sl    = parseFloat(stopLoss)
  if (isNaN(entry) || isNaN(sl)) return null

  const risk = Math.abs(entry - sl)
  if (risk === 0) return null

  const exit = parseFloat(exitPriceOrNull)
  if (!isNaN(exit)) {
    const move = direction === 'LONG' ? exit - entry : entry - exit
    return round4(move / risk)
  }

  const tp = parseFloat(takeProfitOrNull)
  if (!isNaN(tp)) {
    const planned = direction === 'LONG' ? tp - entry : entry - tp
    return round4(planned / risk)
  }

  return null
}

/**
 * Position size calculator.
 * Returns recommended position size so that risk % of balance is lost on SL hit.
 */
function calcPositionSize(balance, riskPercent, entryPrice, stopLoss) {
  const bal   = parseFloat(balance)
  const rPct  = parseFloat(riskPercent)
  const entry = parseFloat(entryPrice)
  const sl    = parseFloat(stopLoss)

  if ([bal, rPct, entry, sl].some(isNaN)) return null

  const riskAmount  = bal * rPct / 100
  const priceDiff   = Math.abs(entry - sl)
  if (priceDiff === 0) return null

  return {
    riskAmount:    round2(riskAmount),
    positionSize:  round4(riskAmount / priceDiff),
    riskPercent:   rPct,
    priceDiff:     round5(priceDiff),
    rewardRisk2:   round2(riskAmount * 2),          // 2R target
    rewardRisk3:   round2(riskAmount * 3),          // 3R target
  }
}

/**
 * Full trade validation against account rules.
 * Returns { violations[], warnings[], isValid }
 */
function validateTrade(trade, account, trades = []) {
  const riskState = calcRiskState(account, trades)
  const { limits } = riskState
  const violations = []
  const warnings   = []

  // — Critical: max drawdown breached
  if (riskState.currentDrawdown >= limits.maxDrawdownLimit) {
    violations.push({
      type:    'CRITICAL',
      rule:    'MAX_DRAWDOWN_BREACHED',
      message: `Max drawdown limit of $${limits.maxDrawdownLimit.toFixed(2)} reached. Account is BREACHED.`,
    })
  }

  // — Critical: daily loss limit hit
  if (riskState.dailyLossUsed >= limits.dailyLossLimit) {
    violations.push({
      type:    'CRITICAL',
      rule:    'DAILY_LOSS_BREACHED',
      message: `Daily loss limit of $${limits.dailyLossLimit.toFixed(2)} reached. STOP trading today.`,
    })
  }

  // — Warning: trade risk exceeds per-trade limit
  const entry = parseFloat(trade.entry_price ?? trade.entry ?? NaN)
  const sl    = parseFloat(trade.stop_loss   ?? trade.stopLoss ?? NaN)
  const size  = parseFloat(trade.position_size ?? trade.size  ?? NaN)

  if (!isNaN(entry) && !isNaN(sl) && !isNaN(size)) {
    const tradeRisk = Math.abs(entry - sl) * size
    if (tradeRisk > limits.riskPerTrade) {
      warnings.push({
        type:    'WARNING',
        rule:    'RISK_PER_TRADE_EXCEEDED',
        message: `Trade risk $${tradeRisk.toFixed(2)} exceeds the $${limits.riskPerTrade.toFixed(2)} per-trade limit.`,
      })
    }
  }

  // — Warning: daily loss > 75%
  if (riskState.dailyLossPct >= 75 && riskState.dailyLossPct < 100) {
    warnings.push({
      type:    'WARNING',
      rule:    'DAILY_LOSS_NEAR_LIMIT',
      message: `Daily loss at ${riskState.dailyLossPct.toFixed(1)}% of limit. Only $${riskState.remainingDailyLoss.toFixed(2)} remaining.`,
    })
  }

  // — Warning: drawdown > 75%
  if (riskState.drawdownPct >= 75 && riskState.drawdownPct < 100) {
    warnings.push({
      type:    'WARNING',
      rule:    'DRAWDOWN_NEAR_LIMIT',
      message: `Drawdown at ${riskState.drawdownPct.toFixed(1)}% of limit. Only $${riskState.remainingDrawdown.toFixed(2)} remaining.`,
    })
  }

  return {
    violations,
    warnings,
    isValid:     violations.length === 0,
    riskState,
  }
}

// Helpers
const round2 = (n) => Math.round(n * 100) / 100
const round4 = (n) => Math.round(n * 10000) / 10000
const round5 = (n) => Math.round(n * 100000) / 100000

module.exports = {
  calcAccountLimits,
  calcRiskState,
  calcTradePnl,
  calcRiskReward,
  calcPositionSize,
  validateTrade,
}
