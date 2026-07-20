const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: 'morga-shine-secret-change-me-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 8 } // 8 hours
}));

// ---------- helpers ----------
function getSettings() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const obj = {};
  rows.forEach(r => obj[r.key] = r.value);
  return obj;
}

function requireAuth(req, res, next) {
  if (req.session && req.session.admin) return next();
  return res.redirect('/admin/login');
}

function requireSuperAdmin(req, res, next) {
  if (req.session && req.session.admin && req.session.admin.role === 'superadmin') return next();
  return res.status(403).send('Only the super admin can access this page.');
}

// ================= PUBLIC SITE =================

app.get('/', (req, res) => {
  const settings = getSettings();
  const services = db.prepare('SELECT * FROM services ORDER BY sort_order').all();
  const reviews = db.prepare('SELECT * FROM reviews ORDER BY sort_order').all();
  res.render('index', { settings, services: services.slice(0, 6), reviews, page: 'home' });
});

app.get('/about', (req, res) => {
  const settings = getSettings();
  res.render('about', { settings, page: 'about' });
});

app.get('/services', (req, res) => {
  const settings = getSettings();
  const services = db.prepare('SELECT * FROM services ORDER BY sort_order').all();
  res.render('services', { settings, services, page: 'services' });
});

app.get('/pricing', (req, res) => {
  const settings = getSettings();
  const pricing = db.prepare('SELECT * FROM pricing ORDER BY sort_order').all();
  res.render('pricing', { settings, pricing, page: 'pricing' });
});

app.get('/contact', (req, res) => {
  const settings = getSettings();
  res.render('contact', { settings, page: 'contact', sent: false });
});

app.post('/contact', (req, res) => {
  // In production: send email / save to a "messages" table.
  // Kept simple here — message is logged server-side.
  const { name, email, phone, message } = req.body;
  console.log('New contact message:', { name, email, phone, message, at: new Date().toISOString() });
  const settings = getSettings();
  res.render('contact', { settings, page: 'contact', sent: true });
});

// ================= ADMIN AUTH =================

app.get('/admin/login', (req, res) => {
  if (req.session && req.session.admin) return res.redirect('/admin');
  res.render('admin/login', { error: null });
});

app.post('/admin/login', (req, res) => {
  const { email, password } = req.body;
  const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get((email || '').trim().toLowerCase());
  if (!admin || !bcrypt.compareSync(password || '', admin.password)) {
    return res.render('admin/login', { error: 'Incorrect email or password.' });
  }
  req.session.admin = { id: admin.id, name: admin.name, email: admin.email, role: admin.role };
  res.redirect('/admin');
});

app.post('/admin/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/admin/login'));
});

// ================= ADMIN DASHBOARD =================

app.get('/admin', requireAuth, (req, res) => {
  const settings = getSettings();
  const services = db.prepare('SELECT * FROM services ORDER BY sort_order').all();
  const pricing = db.prepare('SELECT * FROM pricing ORDER BY sort_order').all();
  const reviews = db.prepare('SELECT * FROM reviews ORDER BY sort_order').all();
  const admins = db.prepare('SELECT id, name, email, role, created_at FROM admins ORDER BY id').all();
  res.render('admin/dashboard', {
    admin: req.session.admin, settings, services, pricing, reviews, admins,
    notice: req.query.notice || null
  });
});

// ---- Settings (company info / contact / about / hero text) ----
app.post('/admin/settings', requireAuth, (req, res) => {
  const update = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  for (const [key, value] of Object.entries(req.body)) {
    update.run(key, value);
  }
  res.redirect('/admin?notice=Settings+updated');
});

// ---- Services CRUD ----
app.post('/admin/services/add', requireAuth, (req, res) => {
  const { title, description, icon } = req.body;
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) m FROM services').get().m;
  db.prepare('INSERT INTO services (title, description, icon, sort_order) VALUES (?, ?, ?, ?)')
    .run(title, description, icon || '✨', maxOrder + 1);
  res.redirect('/admin?notice=Service+added');
});

app.post('/admin/services/edit/:id', requireAuth, (req, res) => {
  const { title, description, icon } = req.body;
  db.prepare('UPDATE services SET title=?, description=?, icon=? WHERE id=?')
    .run(title, description, icon, req.params.id);
  res.redirect('/admin?notice=Service+updated');
});

app.post('/admin/services/delete/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM services WHERE id=?').run(req.params.id);
  res.redirect('/admin?notice=Service+deleted');
});

// ---- Pricing CRUD ----
app.post('/admin/pricing/add', requireAuth, (req, res) => {
  const { plan_name, price, unit, features, highlighted } = req.body;
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) m FROM pricing').get().m;
  db.prepare('INSERT INTO pricing (plan_name, price, unit, features, highlighted, sort_order) VALUES (?, ?, ?, ?, ?, ?)')
    .run(plan_name, price, unit, features, highlighted ? 1 : 0, maxOrder + 1);
  res.redirect('/admin?notice=Pricing+plan+added');
});

app.post('/admin/pricing/edit/:id', requireAuth, (req, res) => {
  const { plan_name, price, unit, features, highlighted } = req.body;
  db.prepare('UPDATE pricing SET plan_name=?, price=?, unit=?, features=?, highlighted=? WHERE id=?')
    .run(plan_name, price, unit, features, highlighted ? 1 : 0, req.params.id);
  res.redirect('/admin?notice=Pricing+plan+updated');
});

app.post('/admin/pricing/delete/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM pricing WHERE id=?').run(req.params.id);
  res.redirect('/admin?notice=Pricing+plan+deleted');
});

// ---- Reviews CRUD ----
app.post('/admin/reviews/add', requireAuth, (req, res) => {
  const { client_name, review_text, rating } = req.body;
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) m FROM reviews').get().m;
  db.prepare('INSERT INTO reviews (client_name, review_text, rating, sort_order) VALUES (?, ?, ?, ?)')
    .run(client_name, review_text, rating || 5, maxOrder + 1);
  res.redirect('/admin?notice=Review+added');
});

app.post('/admin/reviews/edit/:id', requireAuth, (req, res) => {
  const { client_name, review_text, rating } = req.body;
  db.prepare('UPDATE reviews SET client_name=?, review_text=?, rating=? WHERE id=?')
    .run(client_name, review_text, rating, req.params.id);
  res.redirect('/admin?notice=Review+updated');
});

app.post('/admin/reviews/delete/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM reviews WHERE id=?').run(req.params.id);
  res.redirect('/admin?notice=Review+deleted');
});

// ---- Admin user management (super admin only) ----
app.post('/admin/admins/add', requireAuth, requireSuperAdmin, (req, res) => {
  const { name, email, password, role } = req.body;
  const hash = bcrypt.hashSync(password, 10);
  try {
    db.prepare('INSERT INTO admins (name, email, password, role) VALUES (?, ?, ?, ?)')
      .run(name, email.trim().toLowerCase(), hash, role === 'superadmin' ? 'superadmin' : 'admin');
    res.redirect('/admin?notice=Admin+account+created');
  } catch (e) {
    res.redirect('/admin?notice=Could+not+create+admin+(email+may+already+exist)');
  }
});

app.post('/admin/admins/delete/:id', requireAuth, requireSuperAdmin, (req, res) => {
  if (parseInt(req.params.id) === req.session.admin.id) {
    return res.redirect('/admin?notice=You+cannot+delete+your+own+account');
  }
  db.prepare('DELETE FROM admins WHERE id=?').run(req.params.id);
  res.redirect('/admin?notice=Admin+removed');
});

app.post('/admin/admins/role/:id', requireAuth, requireSuperAdmin, (req, res) => {
  const { role } = req.body;
  db.prepare('UPDATE admins SET role=? WHERE id=?').run(role === 'superadmin' ? 'superadmin' : 'admin', req.params.id);
  res.redirect('/admin?notice=Admin+role+updated');
});

// ---- Change own password ----
app.post('/admin/change-password', requireAuth, (req, res) => {
  const { current_password, new_password } = req.body;
  const me = db.prepare('SELECT * FROM admins WHERE id=?').get(req.session.admin.id);
  if (!bcrypt.compareSync(current_password, me.password)) {
    return res.redirect('/admin?notice=Current+password+is+incorrect');
  }
  const hash = bcrypt.hashSync(new_password, 10);
  db.prepare('UPDATE admins SET password=? WHERE id=?').run(hash, me.id);
  res.redirect('/admin?notice=Password+changed');
});

app.listen(PORT, () => {
  console.log(`Morga Shine website running at http://localhost:${PORT}`);
  console.log(`Admin panel: http://localhost:${PORT}/admin/login`);
  console.log(`Default login -> email: admin@morgashine.com | password: MorgaShine2026!`);
});
