// server/routes/accounts.js
const router = require('express').Router()
const { requireAuth } = require('../middleware/authMiddleware')

// All routes require auth
router.use(requireAuth)

// GET /api/accounts
router.get('/', async (req, res) => {
  const db = req.app.locals.db
  try {
    const result = await db.query(
      `SELECT * FROM funded_accounts
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    )
    res.json({ accounts: result.rows })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// GET /api/accounts/:id
router.get('/:id', async (req, res) => {
  const db = req.app.locals.db
  try {
    const result = await db.query(
      'SELECT * FROM funded_accounts WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    )
    if (!result.rows[0]) return res.status(404).json({ error: 'Account not found' })
    res.json({ account: result.rows[0] })
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' })
  }
})

// POST /api/accounts
router.post('/', async (req, res) => {
  const {
    name, broker, capital, current_balance,
    daily_loss_limit, max_drawdown, risk_per_trade,
    profit_target, is_percent, notes
  } = req.body

  if (!name || !capital || !daily_loss_limit || !max_drawdown || !risk_per_trade || !profit_target) {
    return res.status(400).json({ error: 'Missing required fields' })
  }

  const db = req.app.locals.db
  try {
    const result = await db.query(
      `INSERT INTO funded_accounts
         (user_id, name, broker, capital, current_balance, daily_loss_limit,
          max_drawdown, risk_per_trade, profit_target, is_percent, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [
        req.user.id, name, broker || null,
        capital, current_balance || capital,
        daily_loss_limit, max_drawdown, risk_per_trade, profit_target,
        is_percent ?? true, notes || null
      ]
    )
    res.status(201).json({ account: result.rows[0] })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// PUT /api/accounts/:id
router.put('/:id', async (req, res) => {
  const db = req.app.locals.db
  const fields = [
    'name','broker','capital','current_balance','daily_loss_limit',
    'max_drawdown','risk_per_trade','profit_target','is_percent','active','notes'
  ]

  const updates = []
  const values  = []
  fields.forEach(f => {
    if (req.body[f] !== undefined) {
      values.push(req.body[f])
      updates.push(`${f} = $${values.length}`)
    }
  })

  if (updates.length === 0) {
    return res.status(400).json({ error: 'No fields to update' })
  }

  values.push(req.params.id, req.user.id)

  try {
    const result = await db.query(
      `UPDATE funded_accounts SET ${updates.join(', ')}
       WHERE id = $${values.length - 1} AND user_id = $${values.length}
       RETURNING *`,
      values
    )
    if (!result.rows[0]) return res.status(404).json({ error: 'Account not found' })
    res.json({ account: result.rows[0] })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// DELETE /api/accounts/:id
router.delete('/:id', async (req, res) => {
  const db = req.app.locals.db
  try {
    const result = await db.query(
      'DELETE FROM funded_accounts WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    )
    if (!result.rows[0]) return res.status(404).json({ error: 'Account not found' })
    res.json({ message: 'Account deleted successfully' })
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' })
  }
})

module.exports = router
