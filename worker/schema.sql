-- Already applied to the live database "ecleanintx-leads". Used for local development.
CREATE TABLE IF NOT EXISTS leads (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT, contact_pref TEXT, address TEXT, city TEXT, zip TEXT, service TEXT NOT NULL, frequency TEXT, size TEXT, beds TEXT, baths TEXT, addons TEXT, discount TEXT, message TEXT, estimate INTEGER, date TEXT, arrival TEXT, slot_conflict INTEGER NOT NULL DEFAULT 0, marketing_ok INTEGER NOT NULL DEFAULT 0, source TEXT, notes TEXT NOT NULL DEFAULT '', event_id TEXT, sync_note TEXT);
CREATE INDEX IF NOT EXISTS leads_created ON leads(created_at);
CREATE TABLE IF NOT EXISTS slot_holds (date TEXT NOT NULL, arrival TEXT NOT NULL, crew INTEGER NOT NULL, lead_id TEXT, reason TEXT, PRIMARY KEY (date, arrival, crew));
CREATE INDEX IF NOT EXISTS holds_lead ON slot_holds(lead_id);
CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
