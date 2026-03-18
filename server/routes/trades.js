// server/routes/trades.js
const router = require('express').Router()
const { requireAuth } = require('../middleware/authMiddleware')
const { validateTrade, calcTradePnl, calcRiskReward } = require('../../shared/riskEngine')

router.use(requireAuth)

// GET /api/trades  — list with optional filters
router.get('/', async (req, res) => {
  const db = req.app.locals.db
  const { account_id, asset, strategy, direction, from, to, status } = req.query

  const conditions = ['t.user_id = $1']
  const values     = [req.user.id]

  if (account_id) { values.push(account_id);  conditions.push(`t.account_id = $${values.length}`) }
  if (asset)      { values.push(asset);        conditions.push(`t.asset = $${values.length}`) }
  if (strategy)   { values.push(strategy);     conditions.push(`t.strategy = $${values.length}`) }
  if (direction)  { values.push(direction);    conditions.push(`t.direction = $${values.length}`) }
  if (status)     { values.push(status);       conditions.push(`t.status = $${values.length}`) }
  if (from)       { values.push(from);         conditions.push(`t.trade_date >= $${values.length}`) }
  if (to)         { values.push(to);           conditions.push(`t.trade_date <= $${values.length}`) }

  try {
    const result = await db.query(
      `SELECT t.*, fa.name AS account_name
       FROM trades t
       LEFT JOIN funded_accounts fa ON fa.id = t.account_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY t.trade_date DESC, t.created_at DESC`,
      values
    )
    res.json({ trades: result.rows })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// GET /api/trades/:id
router.get('/:id', async (req, res) => {
  const db = req.app.locals.db
  try {
    const result = await db.query(
      'SELECT * FROM trades WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    )
    if (!result.rows[0]) return res.status(404).json({ error: 'Trade not found' })
    res.json({ trade: result.rows[0] })
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' })
  }
})

// POST /api/trades
router.post('/', async (req, res) => {
  const {
    account_id, trade_date, asset, direction, entry_price,
    exit_price, stop_loss, take_profit, position_size,
    strategy, notes, screenshot_url
  } = req.body

  if (!trade_date || !asset || !direction || !entry_price || !position_size) {
    return res.status(400).json({ error: 'Missing required fields' })
  }

  const db = req.app.locals.db

  // Risk validation if account_id provided
  if (account_id) {
    try {
      const [accResult, tradeRows] = await Promise.all([
        db.query('SELECT * FROM funded_accounts WHERE id = $1 AND user_id = $2', [account_id, req.user.id]),
        db.query('SELECT * FROM trades WHERE account_id = $1', [account_id])
      ])
      const account = accResult.rows[0]
      if (account) {
        const { violations, warnings } = validateTrade(req.body, account, tradeRows.rows)
        if (violations.length > 0) {
          return res.status(422).json({ error: 'Rule violation', violations, warnings })
        }
        // Attach warnings but still proceed
        req.riskWarnings = warnings
      }
    } catch (err) {
      console.error('Risk validation error:', err)
    }
  }

  try {
    const result = await db.query(
      `INSERT INTO trades
         (user_id, account_id, trade_date, asset, direction, entry_price,
          exit_price, stop_loss, take_profit, position_size, strategy, notes, screenshot_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING *`,
      [
        req.user.id, account_id || null, trade_date, asset, direction,
        entry_price, exit_price || null, stop_loss || null, take_profit || null,
        position_size, strategy || null, notes || null, screenshot_url || null
      ]
    )

    // Update account balance if account set and trade has exit
    if (account_id && exit_price) {
      const pnl = calcTradePnl(direction, entry_price, exit_price, position_size)
      await db.query(
        'UPDATE funded_accounts SET current_balance = current_balance + $1 WHERE id = $2',
        [pnl, account_id]
      )
    }

    res.status(201).json({
      trade:    result.rows[0],
      warnings: req.riskWarnings || [],
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// PUT /api/trades/:id
router.put('/:id', async (req, res) => {
  const db = req.app.locals.db
  const allowed = [
    'trade_date','asset','direction','entry_price','exit_price',
    'stop_loss','take_profit','position_size','strategy','notes',
    'screenshot_url','account_id'
  ]

  const updates = []
  const values  = []
  allowed.forEach(f => {
    if (req.body[f] !== undefined) {
      values.push(req.body[f])
      updates.push(`${f} = $${values.length}`)
    }
  })

  if (updates.length === 0) return res.status(400).json({ error: 'No fields provided' })

  values.push(req.params.id, req.user.id)
  try {
    // Get old trade to reverse balance if needed
    const old = await db.query('SELECT * FROM trades WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id])
    if (!old.rows[0]) return res.status(404).json({ error: 'Trade not found' })
    const oldTrade = old.rows[0]

    const result = await db.query(
      `UPDATE trades SET ${updates.join(', ')}
       WHERE id = $${values.length - 1} AND user_id = $${values.length}
       RETURNING *`,
      values
    )
    const newTrade = result.rows[0]

    // Re-sync account balance: reverse old PnL, apply new PnL
    if (newTrade.account_id) {
      const oldPnl = oldTrade.pnl || 0
      const newPnl = newTrade.pnl || 0
      const delta  = newPnl - oldPnl
      if (delta !== 0) {
        await db.query(
          'UPDATE funded_accounts SET current_balance = current_balance + $1 WHERE id = $2',
          [delta, newTrade.account_id]
        )
      }
    }

    res.json({ trade: newTrade })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// DELETE /api/trades/:id
router.delete('/:id', async (req, res) => {
  const db = req.app.locals.db
  try {
    const old = await db.query(
      'SELECT * FROM trades WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    )
    if (!old.rows[0]) return res.status(404).json({ error: 'Trade not found' })
    const trade = old.rows[0]

    await db.query('DELETE FROM trades WHERE id = $1', [req.params.id])

    // Reverse balance
    if (trade.account_id && trade.pnl) {
      await db.query(
        'UPDATE funded_accounts SET current_balance = current_balance - $1 WHERE id = $2',
        [trade.pnl, trade.account_id]
      )
    }

    res.json({ message: 'Trade deleted successfully' })
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' })
  }
})

module.exports = router
