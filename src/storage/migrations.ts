export const MIGRATIONS: string[] = [
  `CREATE TABLE IF NOT EXISTS budgets (
    id TEXT PRIMARY KEY NOT NULL,
    category_id TEXT NOT NULL,
    cadence TEXT NOT NULL,
    "limit" REAL NOT NULL,
    spent REAL NOT NULL DEFAULT 0,
    rollover_enabled INTEGER NOT NULL DEFAULT 1,
    rollover_amount REAL NOT NULL DEFAULT 0,
    period_start TEXT NOT NULL,
    period_end TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY NOT NULL,
    category_id TEXT NOT NULL,
    amount REAL NOT NULL,
    merchant TEXT,
    notes TEXT,
    occurred_at TEXT NOT NULL,
    latitude REAL,
    longitude REAL,
    place_name TEXT,
    receipt_uri TEXT,
    ocr_text TEXT,
    is_recurring INTEGER NOT NULL DEFAULT 0,
    recurrence_rule TEXT,
    created_at TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS savings_buckets (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    target_amount REAL NOT NULL,
    current_amount REAL NOT NULL,
    due_date TEXT,
    milestone_percents TEXT
  );`,
  `CREATE TABLE IF NOT EXISTS portfolio_holdings (
    id TEXT PRIMARY KEY NOT NULL,
    symbol TEXT NOT NULL,
    asset_type TEXT NOT NULL,
    quantity REAL NOT NULL,
    cost_basis REAL NOT NULL,
    current_price REAL NOT NULL,
    goal_allocation REAL NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS gold_alerts (
    id TEXT PRIMARY KEY NOT NULL,
    type TEXT NOT NULL,
    threshold_percent REAL,
    threshold_price REAL,
    average_window_days INTEGER,
    purchase_price REAL,
    is_active INTEGER NOT NULL DEFAULT 1,
    last_triggered_at TEXT
  );`,
  `CREATE TABLE IF NOT EXISTS income_sources (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    amount REAL NOT NULL,
    cadence TEXT NOT NULL,
    last_paid_at TEXT,
    notes TEXT,
    created_at TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS gold_watch_zones (
    id TEXT PRIMARY KEY NOT NULL,
    label TEXT NOT NULL,
    direction TEXT NOT NULL,
    threshold_price REAL NOT NULL,
    notes TEXT,
    created_at TEXT NOT NULL
  );`
];
