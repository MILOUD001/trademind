-- ============================================================
-- TradeMind SaaS - PostgreSQL Database Schema
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- USERS TABLE
-- ============================================================
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name          VARCHAR(255),
  avatar_url    TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);

-- ============================================================
-- FUNDED ACCOUNTS TABLE
-- ============================================================
CREATE TABLE funded_accounts (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  name             VARCHAR(255) NOT NULL,
  broker           VARCHAR(255),
  capital          DECIMAL(15,2) NOT NULL,           -- Starting capital
  current_balance  DECIMAL(15,2) NOT NULL,           -- Live balance
  daily_loss_limit DECIMAL(10,4) NOT NULL,           -- % or fixed $
  max_drawdown     DECIMAL(10,4) NOT NULL,           -- % or fixed $
  risk_per_trade   DECIMAL(10,4) NOT NULL,           -- % or fixed $
  profit_target    DECIMAL(10,4) NOT NULL,           -- % or fixed $
  is_percent       BOOLEAN DEFAULT TRUE,             -- TRUE = % values
  active           BOOLEAN DEFAULT TRUE,
  notes            TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_funded_accounts_user_id ON funded_accounts(user_id);
CREATE INDEX idx_funded_accounts_active  ON funded_accounts(user_id, active);

-- ============================================================
-- TRADES TABLE
-- ============================================================
CREATE TABLE trades (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  account_id     UUID REFERENCES funded_accounts(id) ON DELETE SET NULL,
  trade_date     DATE NOT NULL,
  asset          VARCHAR(50) NOT NULL,
  direction      VARCHAR(10) NOT NULL CHECK (direction IN ('LONG', 'SHORT')),
  entry_price    DECIMAL(20,8) NOT NULL,
  exit_price     DECIMAL(20,8),
  stop_loss      DECIMAL(20,8),
  take_profit    DECIMAL(20,8),
  position_size  DECIMAL(20,8) NOT NULL,
  pnl            DECIMAL(15,2),                      -- Calculated on save
  risk_reward    DECIMAL(8,4),                       -- Calculated on save
  strategy       VARCHAR(100),
  notes          TEXT,
  screenshot_url TEXT,
  status         VARCHAR(20) DEFAULT 'OPEN'
                   CHECK (status IN ('OPEN', 'WIN', 'LOSS', 'BREAKEVEN')),
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_trades_user_id    ON trades(user_id);
CREATE INDEX idx_trades_account_id ON trades(account_id);
CREATE INDEX idx_trades_date       ON trades(trade_date DESC);
CREATE INDEX idx_trades_asset      ON trades(asset);
CREATE INDEX idx_trades_strategy   ON trades(strategy);
-- Composite index for dashboard analytics queries
CREATE INDEX idx_trades_user_date  ON trades(user_id, trade_date DESC);

-- ============================================================
-- UPDATED_AT AUTO-TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION fn_update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION fn_update_updated_at();

CREATE TRIGGER trg_funded_accounts_updated_at
  BEFORE UPDATE ON funded_accounts
  FOR EACH ROW EXECUTE FUNCTION fn_update_updated_at();

CREATE TRIGGER trg_trades_updated_at
  BEFORE UPDATE ON trades
  FOR EACH ROW EXECUTE FUNCTION fn_update_updated_at();

-- ============================================================
-- AUTO-CALCULATE PNL & STATUS ON INSERT/UPDATE
-- ============================================================
CREATE OR REPLACE FUNCTION fn_calc_trade_metrics()
RETURNS TRIGGER AS $$
DECLARE
  risk_pips  DECIMAL;
  reward_actual DECIMAL;
BEGIN
  -- Calculate PnL if exit price is set
  IF NEW.exit_price IS NOT NULL THEN
    IF NEW.direction = 'LONG' THEN
      NEW.pnl := (NEW.exit_price - NEW.entry_price) * NEW.position_size;
    ELSE
      NEW.pnl := (NEW.entry_price - NEW.exit_price) * NEW.position_size;
    END IF;

    -- Auto-set status
    IF NEW.pnl > 0 THEN
      NEW.status := 'WIN';
    ELSIF NEW.pnl < 0 THEN
      NEW.status := 'LOSS';
    ELSE
      NEW.status := 'BREAKEVEN';
    END IF;
  END IF;

  -- Calculate Risk/Reward
  IF NEW.stop_loss IS NOT NULL AND NEW.exit_price IS NOT NULL THEN
    risk_pips := ABS(NEW.entry_price - NEW.stop_loss);
    IF risk_pips > 0 THEN
      IF NEW.direction = 'LONG' THEN
        reward_actual := NEW.exit_price - NEW.entry_price;
      ELSE
        reward_actual := NEW.entry_price - NEW.exit_price;
      END IF;
      NEW.risk_reward := reward_actual / risk_pips;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_trades_calc_metrics
  BEFORE INSERT OR UPDATE ON trades
  FOR EACH ROW EXECUTE FUNCTION fn_calc_trade_metrics();

-- ============================================================
-- SEED DATA (optional, for dev/testing)
-- ============================================================
-- Run separately: \i seed.sql
