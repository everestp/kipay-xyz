/*
# Crypto Payment Gateway - Core Schema

## Overview
Creates the complete data model for a multi-currency crypto payment gateway merchant dashboard.
Supports USDT, USDC, POL, and ETH across Polygon, Solana, and Ethereum networks.

## New Tables

1. **merchants** - Merchant business profiles
   - id (uuid PK), business_name, email, created_at

2. **merchant_wallets** - Receiving wallets per currency/network
   - id (uuid PK), merchant_id (FK), currency, network, wallet_address, is_active, created_at

3. **api_keys** - Merchant API key management
   - id (uuid PK), merchant_id (FK), name, key_prefix, key_hash, is_active, created_at

4. **invoices** - Payment requests with QR data
   - id (uuid PK), merchant_id (FK), amount_usd, currency, network, amount_crypto,
     status, deposit_address, qr_code_data, expires_at, created_at

5. **transactions** - Confirmed on-chain transactions (replay-protected)
   - id (uuid PK), invoice_id (FK), tx_hash, amount_received, network, confirmed_at

## Security
- RLS enabled on all tables.
- Single-tenant demo: policies use `TO anon, authenticated` with `USING (true)` since
  this is an intentionally shared demo merchant dashboard with no sign-in screen.

## Notes
1. All tables use gen_random_uuid() for primary keys.
2. Timestamps default to now().
3. Foreign keys have ON DELETE CASCADE for clean data relationships.
4. Indexes on frequently-queried columns (merchant_id, status, invoice_id).
*/

-- ============ MERCHANTS ============
CREATE TABLE IF NOT EXISTS merchants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_name text NOT NULL,
  email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE merchants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_merchants" ON merchants;
CREATE POLICY "anon_read_merchants" ON merchants FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_merchants" ON merchants;
CREATE POLICY "anon_insert_merchants" ON merchants FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_merchants" ON merchants;
CREATE POLICY "anon_update_merchants" ON merchants FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

-- ============ MERCHANT WALLETS ============
CREATE TABLE IF NOT EXISTS merchant_wallets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  currency text NOT NULL CHECK (currency IN ('USDT','USDC','POL','ETH')),
  network text NOT NULL CHECK (network IN ('polygon','solana','ethereum')),
  wallet_address text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE merchant_wallets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_wallets" ON merchant_wallets;
CREATE POLICY "anon_read_wallets" ON merchant_wallets FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_wallets" ON merchant_wallets;
CREATE POLICY "anon_insert_wallets" ON merchant_wallets FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_wallets" ON merchant_wallets;
CREATE POLICY "anon_update_wallets" ON merchant_wallets FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_wallets" ON merchant_wallets;
CREATE POLICY "anon_delete_wallets" ON merchant_wallets FOR DELETE
  TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_wallets_merchant ON merchant_wallets(merchant_id);

-- ============ API KEYS ============
CREATE TABLE IF NOT EXISTS api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  name text NOT NULL,
  key_prefix text NOT NULL,
  key_hash text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_apikeys" ON api_keys;
CREATE POLICY "anon_read_apikeys" ON api_keys FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_apikeys" ON api_keys;
CREATE POLICY "anon_insert_apikeys" ON api_keys FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_apikeys" ON api_keys;
CREATE POLICY "anon_update_apikeys" ON api_keys FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_apikeys" ON api_keys;
CREATE POLICY "anon_delete_apikeys" ON api_keys FOR DELETE
  TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_apikeys_merchant ON api_keys(merchant_id);

-- ============ INVOICES ============
CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  amount_usd numeric(12,2) NOT NULL,
  currency text NOT NULL CHECK (currency IN ('USDT','USDC','POL','ETH')),
  network text NOT NULL CHECK (network IN ('polygon','solana','ethereum')),
  amount_crypto numeric(18,8) NOT NULL,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','DETECTED','CONFIRMED','EXPIRED','FAILED')),
  deposit_address text NOT NULL,
  qr_code_data text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_invoices" ON invoices;
CREATE POLICY "anon_read_invoices" ON invoices FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_invoices" ON invoices;
CREATE POLICY "anon_insert_invoices" ON invoices FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_invoices" ON invoices;
CREATE POLICY "anon_update_invoices" ON invoices FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_invoices" ON invoices;
CREATE POLICY "anon_delete_invoices" ON invoices FOR DELETE
  TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_invoices_merchant ON invoices(merchant_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_created ON invoices(created_at DESC);

-- ============ TRANSACTIONS ============
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  tx_hash text NOT NULL UNIQUE,
  amount_received numeric(18,8) NOT NULL,
  network text NOT NULL CHECK (network IN ('polygon','solana','ethereum')),
  confirmed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_transactions" ON transactions;
CREATE POLICY "anon_read_transactions" ON transactions FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_transactions" ON transactions;
CREATE POLICY "anon_insert_transactions" ON transactions FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_transactions" ON transactions;
CREATE POLICY "anon_delete_transactions" ON transactions FOR DELETE
  TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_tx_invoice ON transactions(invoice_id);
CREATE INDEX IF NOT EXISTS idx_tx_confirmed ON transactions(confirmed_at DESC);