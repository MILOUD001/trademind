// server/index.js
// ============================================================
// TradeMind API Server — Express + PostgreSQL
// ============================================================
require('dotenv').config()
const express  = require('express')
const cors     = require('cors')
const helmet   = require('helmet')
const morgan   = require('morgan')
const { Pool } = require('pg')
const path     = require('path')

const app  = express()
const PORT = process.env.PORT || 4000

// ============================================================
// DATABASE
// ============================================================
const db = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/tradem',
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
})

// Test DB connection on startup
db.connect()
  .then(client => {
    console.log('✅ Connected to PostgreSQL')
    client.release()
  })
  .catch(err => {
    console.error('❌ Database connection failed:', err.message)
    process.exit(1)
  })

// Make db available to all routes via app.locals
app.locals.db = db

// ============================================================
// MIDDLEWARE
// ============================================================
app.use(helmet())
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))
app.use(morgan('dev'))

// ============================================================
// ROUTES
// ============================================================
app.use('/api/auth',      require('./routes/auth'))
app.use('/api/accounts',  require('./routes/accounts'))
app.use('/api/trades',    require('./routes/trades'))
app.use('/api/analytics', require('./routes/analytics'))

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() })
})

// Serve React production build
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/dist')))
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/dist/index.html'))
  })
}

// ============================================================
// GLOBAL ERROR HANDLER
// ============================================================
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err)
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message,
  })
})

// ============================================================
// START
// ============================================================
app.listen(PORT, () => {
  console.log(`🚀 TradeMind API running on http://localhost:${PORT}`)
  console.log(`   ENV: ${process.env.NODE_ENV || 'development'}`)
})

module.exports = app
