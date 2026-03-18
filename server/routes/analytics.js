// server/routes/analytics.js
const router = require('express').Router()
const { requireAuth } = require('../middleware/authMiddleware')

router.use(requireAuth)

// GET /api/analytics?account_id=&from=&to=
router.get('/', async (req, res) => {
  const db = req.app.locals.db
  const { account_id, from, to } = req.query
  const uid = req.user.id

  const conditions = ['user_id = $1', "status IN ('WIN','LOSS','BREAKEVEN')"]
  const values     = [uid]

  if (account_id) { values.push(account_id); conditions.push(`account_id = $${values.length}`) }
  if (from)       { values.push(from);        conditions.push(`trade_date >= $${values.length}`) }
  if (to)         { values.push(to);          conditions.push(`trade_date <= $${values.length}`) }

  const where = `WHERE ${conditions.join(' AND ')}`

  try {
    // ---- Summary stats ----
    const summary = await db.query(
      `SELECT
         COUNT(*)::int                                         AS total_trades,
         COUNT(*) FILTER (WHERE pnl > 0)::int                 AS wins,
         COUNT(*) FILTER (WHERE pnl < 0)::int                 AS losses,
         ROUND(SUM(pnl)::numeric, 2)                          AS net_pnl,
         ROUND(AVG(pnl)::numeric, 2)                          AS avg_pnl,
         ROUND(MAX(pnl)::numeric, 2)                          AS best_trade,
         ROUND(MIN(pnl)::numeric, 2)                          AS worst_trade,
         ROUND(AVG(pnl) FILTER (WHERE pnl > 0)::numeric, 2)  AS avg_win,
         ROUND(AVG(pnl) FILTER (WHERE pnl < 0)::numeric, 2)  AS avg_loss,
         ROUND(SUM(pnl) FILTER (WHERE pnl > 0)::numeric, 2)  AS gross_profit,
         ROUND(ABS(SUM(pnl) FILTER (WHERE pnl < 0))::numeric, 2) AS gross_loss,
         ROUND(AVG(risk_reward)::numeric, 4)                  AS avg_rr
       FROM trades ${where}`,
      values
    )
    const s = summary.rows[0]

    const winRate = s.total_trades > 0
      ? Math.round((s.wins / s.total_trades) * 100)
      : 0
    const profitFactor = s.gross_loss > 0
      ? (s.gross_profit / s.gross_loss).toFixed(2)
      : s.gross_profit > 0 ? '∞' : '0'

    // ---- Monthly PnL ----
    const monthly = await db.query(
      `SELECT
         TO_CHAR(trade_date, 'YYYY-MM') AS month,
         ROUND(SUM(pnl)::numeric, 2)    AS pnl,
         COUNT(*)::int                  AS trades,
         COUNT(*) FILTER (WHERE pnl > 0)::int AS wins
       FROM trades ${where}
       GROUP BY month ORDER BY month`,
      values
    )

    // ---- Strategy performance ----
    const strategies = await db.query(
      `SELECT
         COALESCE(strategy, 'Untagged') AS strategy,
         ROUND(SUM(pnl)::numeric, 2)    AS pnl,
         COUNT(*)::int                  AS trades,
         COUNT(*) FILTER (WHERE pnl > 0)::int AS wins
       FROM trades ${where}
       GROUP BY strategy ORDER BY pnl DESC`,
      values
    )

    // ---- Asset performance ----
    const assets = await db.query(
      `SELECT
         asset,
         ROUND(SUM(pnl)::numeric, 2) AS pnl,
         COUNT(*)::int               AS trades,
         COUNT(*) FILTER (WHERE pnl > 0)::int AS wins
       FROM trades ${where}
       GROUP BY asset ORDER BY pnl DESC`,
      values
    )

    // ---- Equity curve (running balance) ----
    const equity = await db.query(
      `SELECT
         trade_date,
         ROUND(SUM(pnl) OVER (ORDER BY trade_date, created_at)::numeric, 2) AS cumulative_pnl,
         pnl
       FROM trades ${where}
       ORDER BY trade_date, created_at`,
      values
    )

    // ---- Day-of-week performance ----
    const byDay = await db.query(
      `SELECT
         TO_CHAR(trade_date, 'Dy') AS day,
         ROUND(SUM(pnl)::numeric, 2) AS pnl,
         COUNT(*)::int AS trades
       FROM trades ${where}
       GROUP BY day ORDER BY MIN(EXTRACT(DOW FROM trade_date))`,
      values
    )

    res.json({
      summary: {
        ...s,
        win_rate:      winRate,
        profit_factor: profitFactor,
      },
      monthly:    monthly.rows,
      strategies: strategies.rows,
      assets:     assets.rows,
      equity:     equity.rows,
      byDay:      byDay.rows,
    })
  } catch (err) {
    console.error('analytics error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

module.exports = router
