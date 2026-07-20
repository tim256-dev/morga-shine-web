const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const db = new Database(path.join(__dirname, 'data.sqlite'));
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin', -- 'superadmin' or 'admin'
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT DEFAULT '✨',
  sort_order INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS pricing (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  plan_name TEXT NOT NULL,
  price TEXT NOT NULL,
  unit TEXT DEFAULT '',
  features TEXT NOT NULL, -- newline separated
  highlighted INTEGER DEFAULT 0,
  sort_order INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_name TEXT NOT NULL,
  review_text TEXT NOT NULL,
  rating INTEGER DEFAULT 5,
  sort_order INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);
`);

// --- Seed default content only if tables are empty ---

function seedSettings() {
  const defaults = {
    company_name: 'Morga Shine Cleaners Ltd',
    tagline: "We don't just clean, we Morga Shine it.",
    founded_year: '2021',
    phone_1: '0777 081 644',
    phone_2: '0743 989 699',
    email: 'info@morgashinecleaners.com',
    address: 'Kampala, Uganda',
    TWITTER: '@unblessed_',
    instagram: '',
    whatsapp: '+256 743989699',
    about_text: "Morga Shine Cleaners Ltd was founded in 2021 with a simple belief: a clean space changes how people feel. What started as a small team with mops, ladders and a lot of determination has grown into a trusted cleaning partner for homes, offices and construction sites across Kampala and beyond.\n\nWe've scrubbed sofas, scaled multi-storey facades on cherry pickers, scaled roofs tile by tile, and fumigated spaces from top to bottom. Every job, big or small, gets the same attention to detail and the same promise: we don't just clean, we Morga Shine it.",
    mission_text: "To deliver dependable, thorough and eco-conscious cleaning services that protect the health, comfort and value of every home, office and property we touch.",
    hero_heading: 'Your Space. Our Passion. Perfect Results.',
    hero_sub: 'Professional cleaning for homes, offices and construction sites across Kampala — trusted, trained, and equipped to get the job done right.'
  };
  const get = db.prepare('SELECT value FROM settings WHERE key = ?');
  const insert = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaults)) {
    if (!get.get(k)) insert.run(k, v);
  }
}

function seedServices() {
  const count = db.prepare('SELECT COUNT(*) c FROM services').get().c;
  if (count > 0) return;
  const rows = [
    ['Post-Construction Cleaning', 'Builders leave dust, cement and debris behind — we leave a move-in ready space. Full strip-down cleaning for newly built or renovated homes and offices.', '🏗️'],
    ['Sofa & Upholstery Cleaning', 'Deep steam and shampoo cleaning that lifts stains, dust mites and odours out of sofas, chairs and mattresses without soaking the fabric.', '🛋️'],
    ['Home & Office Cleaning', 'Routine or one-off cleaning for residential and commercial spaces — floors, surfaces, washrooms and everything in between.', '🏠'],
    ['Roof Tile Cleaning', 'High-pressure washing that removes moss, algae and grime from roof tiles, restoring colour and protecting the roofing material.', '🏘️'],
    ['Fumigation Services', 'Safe, effective pest control treatments for homes, offices and warehouses using products that are tough on pests and gentle on people.', '🐝'],
    ['Pavers & Driveway Cleaning', 'Pressure-washing for paved compounds, driveways and walkways that brings back the original colour and removes years of buildup.', '🧱'],
    ['Facade & High-Rise Washing', 'Cherry-picker assisted exterior washing for multi-storey buildings, shopfronts and commercial facades.', '🏢'],
    ['Window Cleaning', 'Streak-free interior and exterior window cleaning for homes, offices and storefronts.', '🪟'],
  ];
  const insert = db.prepare('INSERT INTO services (title, description, icon, sort_order) VALUES (?, ?, ?, ?)');
  rows.forEach((r, i) => insert.run(r[0], r[1], r[2], i));
}

function seedPricing() {
  const count = db.prepare('SELECT COUNT(*) c FROM pricing').get().c;
  if (count > 0) return;
  const rows = [
    ['Basic Clean', 'From UGX 80,000', 'per visit', 'Single room or small apartment\nDusting, surfaces & floors\nWashroom cleaning\nTrained 2-person team', 0],
    ['Standard Home/Office', 'From UGX 180,000', 'per visit', 'Full house or office unit\nKitchen & washrooms deep clean\nWindow sills & glass\nEco-friendly products\nFlexible scheduling', 1],
    ['Post-Construction', 'Custom Quote', 'per project', 'Full debris & dust removal\nFloor polishing & paver wash\nWindow & glass cleaning\nMove-in ready guarantee', 0],
    ['Upholstery & Sofa Care', 'From UGX 40,000', 'per seat', 'Steam extraction cleaning\nStain & odour treatment\nFast drying technique\nFabric-safe products', 0],
  ];
  const insert = db.prepare('INSERT INTO pricing (plan_name, price, unit, features, highlighted, sort_order) VALUES (?, ?, ?, ?, ?, ?)');
  rows.forEach((r, i) => insert.run(r[0], r[1], r[2], r[3], r[4], i));
}

function seedReviews() {
  const count = db.prepare('SELECT COUNT(*) c FROM reviews').get().c;
  if (count > 0) return;
  const rows = [
    ['Patricia N.', "The team handled our post-construction cleanup in Naalya and honestly I didn't think the floors could look that good. Showed up on time, worked fast, and left the place smelling fresh.", 5],
    ['David K.', 'Booked them for sofa cleaning after our dog turned our cream sofas grey. Two hours later they looked brand new. Will definitely call them again before our next party.', 5],
    ['Grace A.', 'We use Morga Shine for our office every two weeks now. Reliable, polite staff, and they never need reminding about the schedule.', 5],
    ['Moses T.', 'Had them wash our roof tiles and the front facade of a 3-storey building in Ntinda. Professional crew, came with their own equipment including a cherry picker. Solid work.', 4],
  ];
  const insert = db.prepare('INSERT INTO reviews (client_name, review_text, rating, sort_order) VALUES (?, ?, ?, ?)');
  rows.forEach((r, i) => insert.run(r[0], r[1], r[2], i));
}

function seedAdmin() {
  const count = db.prepare('SELECT COUNT(*) c FROM admins').get().c;
  if (count > 0) return;
  const hash = bcrypt.hashSync('MorgaShine2026!', 10);
  db.prepare('INSERT INTO admins (name, email, password, role) VALUES (?, ?, ?, ?)')
    .run('Super Admin', 'admin@morgashine.com', hash, 'superadmin');
}

seedSettings();
seedServices();
seedPricing();
seedReviews();
seedAdmin();

module.exports = db;
