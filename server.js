const express = require('express');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const multer = require('multer');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const compression = require('compression');
const fs = require('fs');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'default-secret';

// Middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      scriptSrcAttr: ["'unsafe-inline'"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "blob:", "https:"],
      connectSrc: ["'self'"],
    }
  }
}));
app.use(compression());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Set view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests, please try again later.'
});
app.use('/api/', apiLimiter);

// Database setup
// Ensure data directory exists
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new sqlite3.Database(path.join(__dirname, 'data', 'studio.db'));

// Initialize database
function initDB() {
  db.serialize(() => {
    // Site settings
    db.run(`CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT UNIQUE NOT NULL,
      value TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Hero section
    db.run(`CREATE TABLE IF NOT EXISTS hero (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      headline TEXT,
      headline_scramble_words TEXT,
      subtitle_line1 TEXT,
      subtitle_line2 TEXT,
      subtitle_line3 TEXT,
      subtitle_scramble_words TEXT,
      description TEXT,
      cta_text TEXT,
      cta_link TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // About section
    db.run(`CREATE TABLE IF NOT EXISTS about (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT,
      title_scramble_word TEXT,
      description TEXT,
      location TEXT,
      availability TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Services
    db.run(`CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      icon TEXT,
      order_index INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1
    )`);

    // Projects/Portfolio
    db.run(`CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT,
      image TEXT,
      description TEXT,
      link TEXT,
      order_index INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Awards
    db.run(`CREATE TABLE IF NOT EXISTS awards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      platform TEXT,
      recognition TEXT,
      project TEXT,
      year TEXT,
      order_index INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1
    )`);

    // Contact info
    db.run(`CREATE TABLE IF NOT EXISTS contact (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT,
      phone TEXT,
      address TEXT,
      social_links TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Messages (contact form submissions)
    db.run(`CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT,
      message TEXT NOT NULL,
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Insert default data if tables are empty
    db.get("SELECT COUNT(*) as count FROM hero", (err, row) => {
      if (row.count === 0) {
        db.run(`INSERT INTO hero (headline, headline_scramble_words, subtitle_line1, subtitle_line2, subtitle_line3, subtitle_scramble_words, description, cta_text, cta_link) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          ["The creative studio you've been eager to meet.", "creative,meet",
           "Based in Your City", "available worldwide", '', '',
           "We create stunning digital experiences that captivate and convert.",
           "Get in Touch", "#contact"]);
      }
    });

    db.get("SELECT COUNT(*) as count FROM about", (err, row) => {
      if (row.count === 0) {
        db.run(`INSERT INTO about (title, title_scramble_word, description, location, availability) 
                VALUES (?, ?, ?, ?, ?)`,
          ["We are Studio YourName, a creative agency based in YourCity.",
           "YourName",
           "We create websites, branding, graphics, and digital marketing solutions. We support businesses in building and managing their online identity.",
           "Your City, Country",
           "Available Worldwide"]);
      }
    });

    db.get("SELECT COUNT(*) as count FROM services", (err, row) => {
      if (row.count === 0) {
        const defaultServices = [
          ['Brand Identity', 'palette', 0],
          ['Graphic Design', 'brush', 1],
          ['Web Design', 'monitor', 2],
          ['Packaging Design', 'box', 3],
          ['User Experience', 'users', 4],
          ['User Interface', 'layout', 5],
          ['Art Direction', 'compass', 6],
          ['Iconography', 'shapes', 7],
          ['Illustration', 'pen-tool', 8],
          ['3D', 'cube', 9],
          ['Front-end Development', 'code', 10],
          ['Back-end Development', 'server', 11],
          ['E-commerce', 'shopping-cart', 12],
          ['Digital Publishing', 'book-open', 13],
          ['Cloud Software', 'cloud', 14],
          ['App Development', 'smartphone', 15],
          ['Web Marketing', 'trending-up', 16],
          ['Email Marketing', 'mail', 17],
          ['Social Media', 'share-2', 18],
          ['Digital Advertising', 'target', 19],
          ['Communication Strategy', 'message-circle', 20],
          ['Photography', 'camera', 21],
          ['Video Production', 'video', 22],
          ['Editorial Design', 'type', 23],
          ['SEO & SEM', 'search', 24]
        ];
        const stmt = db.prepare("INSERT INTO services (name, icon, order_index) VALUES (?, ?, ?)");
        defaultServices.forEach(s => stmt.run(s));
        stmt.finalize();
      }
    });

    db.get("SELECT COUNT(*) as count FROM contact", (err, row) => {
      if (row.count === 0) {
        db.run(`INSERT INTO contact (email, phone, address, social_links) 
                VALUES (?, ?, ?, ?)`,
          ['hello@yourstudio.com', '+1 234 567 890', '123 Creative Street, Your City, Country',
           JSON.stringify({
             instagram: 'https://instagram.com/yourstudio',
             twitter: 'https://twitter.com/yourstudio',
             linkedin: 'https://linkedin.com/company/yourstudio',
             dribbble: 'https://dribbble.com/yourstudio'
           })]);
      }
    });

    db.get("SELECT COUNT(*) as count FROM projects", (err, row) => {
      if (row.count === 0) {
        db.run(`INSERT INTO projects (title, category, image, description, link, order_index) VALUES 
          (?, ?, ?, ?, ?, ?),
          (?, ?, ?, ?, ?, ?),
          (?, ?, ?, ?, ?, ?)`,
          ["Project Alpha", "Branding", "/images/project1.jpg", "Brand identity for a luxury jewelry brand", "#", 0,
           "Project Beta", "Packaging", "/images/project2.jpg", "Wine label design for an Italian vineyard", "#", 1,
           "Project Gamma", "Architecture", "/images/project3.jpg", "Interior design documentation for a historic building", "#", 2]);
      }
    });

    db.get("SELECT COUNT(*) as count FROM awards", (err, row) => {
      if (row.count === 0) {
        db.run(`INSERT INTO awards (platform, recognition, project, year, order_index) VALUES
          (?, ?, ?, ?, ?),
          (?, ?, ?, ?, ?),
          (?, ?, ?, ?, ?)`,
          ["Awwwards", "Site of the Day", "Project Alpha", "2025", 0,
           "CSS Design Awards", "Best UI Design", "Project Beta", "2025", 1,
           "FWA", "Mobile Excellence", "Project Gamma", "2024", 2]);
      }
    });
  });
}

initDB();

// Multer setup for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, 'uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp|svg/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Only image files are allowed'));
  }
});

// Ensure uploads directory exists
if (!fs.existsSync(path.join(__dirname, 'uploads'))) {
  fs.mkdirSync(path.join(__dirname, 'uploads'));
}

// Auth middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access denied' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
}

// Debug route - remove in production
app.get('/api/debug', (req, res) => {
  res.json({
    jwt_secret_set: !!process.env.JWT_SECRET,
    hash_set: !!process.env.ADMIN_PASSWORD_HASH,
    hash_length: process.env.ADMIN_PASSWORD_HASH ? process.env.ADMIN_PASSWORD_HASH.length : 0,
    hash_prefix: process.env.ADMIN_PASSWORD_HASH ? process.env.ADMIN_PASSWORD_HASH.substring(0, 20) + '...' : null
  });
});

// ==================== API ROUTES ====================

// Auth
app.post('/api/auth/login', [
  body('password').notEmpty()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { password } = req.body;
  const hash = process.env.ADMIN_PASSWORD_HASH;

  if (!hash) {
    console.error('ADMIN_PASSWORD_HASH not set in .env');
    return res.status(500).json({ error: 'Server configuration error' });
  }

  try {
    console.log('Login attempt with password:', password);
    console.log('Hash from env:', hash.substring(0, 20) + '...');

    const result = bcrypt.compareSync(password, hash);
    console.log('Bcrypt compare result:', result);

    if (!result) {
      return res.status(401).json({ error: 'Invalid password' });
    }
    const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, message: 'Login successful' });
  } catch (err) {
    console.error('Bcrypt error:', err);
    return res.status(500).json({ error: 'Authentication error: ' + err.message });
  }
});

// Get all site data
app.get('/api/site-data', (req, res) => {
  const data = {};

  db.get("SELECT * FROM hero LIMIT 1", (err, hero) => {
    if (err) return res.status(500).json({ error: err.message });
    data.hero = hero;

    db.get("SELECT * FROM about LIMIT 1", (err, about) => {
      if (err) return res.status(500).json({ error: err.message });
      data.about = about;

      db.all("SELECT * FROM services WHERE is_active = 1 ORDER BY order_index", (err, services) => {
        if (err) return res.status(500).json({ error: err.message });
        data.services = services;

        db.all("SELECT * FROM projects WHERE is_active = 1 ORDER BY order_index", (err, projects) => {
          if (err) return res.status(500).json({ error: err.message });
          data.projects = projects;

          db.all("SELECT * FROM awards WHERE is_active = 1 ORDER BY order_index", (err, awards) => {
            if (err) return res.status(500).json({ error: err.message });
            data.awards = awards;

            db.get("SELECT * FROM contact LIMIT 1", (err, contact) => {
              if (err) return res.status(500).json({ error: err.message });
              data.contact = contact;
              if (contact && contact.social_links) {
                try {
                  data.contact.social_links = JSON.parse(contact.social_links);
                } catch(e) {}
              }

              db.all("SELECT key, value FROM settings", (err, settings) => {
                if (err) return res.status(500).json({ error: err.message });
                data.settings = {};
                settings.forEach(s => data.settings[s.key] = s.value);
                res.json(data);
              });
            });
          });
        });
      });
    });
  });
});

// Update hero
app.put('/api/hero', authenticateToken, [
  body('headline').optional(),
  body('headline_scramble_words').optional(),
  body('subtitle_line1').optional(),
  body('subtitle_line2').optional(),
  body('subtitle_line3').optional(),
  body('subtitle_scramble_words').optional(),
  body('description').optional(),
  body('cta_text').optional(),
  body('cta_link').optional()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const fields = ['headline', 'headline_scramble_words', 'subtitle_line1', 'subtitle_line2', 
                  'subtitle_line3', 'subtitle_scramble_words', 'description', 'cta_text', 'cta_link'];
  const updates = [];
  const values = [];

  fields.forEach(field => {
    if (req.body[field] !== undefined) {
      updates.push(`${field} = ?`);
      values.push(req.body[field]);
    }
  });

  if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });

  values.push(new Date().toISOString());
  db.run(`UPDATE hero SET ${updates.join(', ')}, updated_at = ? WHERE id = 1`, values, function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Hero updated successfully' });
  });
});

// Update about
app.put('/api/about', authenticateToken, [
  body('title').optional(),
  body('title_scramble_word').optional(),
  body('description').optional(),
  body('location').optional(),
  body('availability').optional()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const fields = ['title', 'title_scramble_word', 'description', 'location', 'availability'];
  const updates = [];
  const values = [];

  fields.forEach(field => {
    if (req.body[field] !== undefined) {
      updates.push(`${field} = ?`);
      values.push(req.body[field]);
    }
  });

  if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });

  values.push(new Date().toISOString());
  db.run(`UPDATE about SET ${updates.join(', ')}, updated_at = ? WHERE id = 1`, values, function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'About updated successfully' });
  });
});

// Services CRUD
app.get('/api/services', (req, res) => {
  db.all("SELECT * FROM services WHERE is_active = 1 ORDER BY order_index", (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/services', authenticateToken, [
  body('name').notEmpty(),
  body('icon').optional(),
  body('order_index').optional().isInt()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { name, icon, order_index } = req.body;
  db.run("INSERT INTO services (name, icon, order_index) VALUES (?, ?, ?)", 
    [name, icon || 'star', order_index || 0], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ id: this.lastID, message: 'Service created' });
  });
});

app.put('/api/services/:id', authenticateToken, (req, res) => {
  const { name, icon, order_index, is_active } = req.body;
  db.run("UPDATE services SET name = ?, icon = ?, order_index = ?, is_active = ? WHERE id = ?",
    [name, icon, order_index, is_active, req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Service updated' });
  });
});

app.delete('/api/services/:id', authenticateToken, (req, res) => {
  db.run("UPDATE services SET is_active = 0 WHERE id = ?", [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Service deleted' });
  });
});

// Projects CRUD
app.get('/api/projects', (req, res) => {
  db.all("SELECT * FROM projects WHERE is_active = 1 ORDER BY order_index", (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/projects', authenticateToken, upload.single('image'), [
  body('title').notEmpty(),
  body('category').optional(),
  body('description').optional(),
  body('link').optional(),
  body('order_index').optional().isInt()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { title, category, description, link, order_index } = req.body;
  const image = req.file ? '/uploads/' + req.file.filename : '/images/placeholder.jpg';

  db.run("INSERT INTO projects (title, category, image, description, link, order_index) VALUES (?, ?, ?, ?, ?, ?)",
    [title, category, image, description, link, order_index || 0], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ id: this.lastID, message: 'Project created' });
  });
});

app.put('/api/projects/:id', authenticateToken, upload.single('image'), (req, res) => {
  const { title, category, description, link, order_index, is_active } = req.body;
  let image = req.file ? '/uploads/' + req.file.filename : null;

  if (image) {
    db.run("UPDATE projects SET title = ?, category = ?, image = ?, description = ?, link = ?, order_index = ?, is_active = ? WHERE id = ?",
      [title, category, image, description, link, order_index, is_active, req.params.id], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: 'Project updated' });
    });
  } else {
    db.run("UPDATE projects SET title = ?, category = ?, description = ?, link = ?, order_index = ?, is_active = ? WHERE id = ?",
      [title, category, description, link, order_index, is_active, req.params.id], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: 'Project updated' });
    });
  }
});

app.delete('/api/projects/:id', authenticateToken, (req, res) => {
  db.run("UPDATE projects SET is_active = 0 WHERE id = ?", [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Project deleted' });
  });
});

// Awards CRUD
app.get('/api/awards', (req, res) => {
  db.all("SELECT * FROM awards WHERE is_active = 1 ORDER BY order_index", (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/awards', authenticateToken, [
  body('platform').notEmpty(),
  body('recognition').notEmpty(),
  body('project').notEmpty(),
  body('year').notEmpty(),
  body('order_index').optional().isInt()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { platform, recognition, project, year, order_index } = req.body;
  db.run("INSERT INTO awards (platform, recognition, project, year, order_index) VALUES (?, ?, ?, ?, ?)",
    [platform, recognition, project, year, order_index || 0], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ id: this.lastID, message: 'Award created' });
  });
});

app.put('/api/awards/:id', authenticateToken, (req, res) => {
  const { platform, recognition, project, year, order_index, is_active } = req.body;
  db.run("UPDATE awards SET platform = ?, recognition = ?, project = ?, year = ?, order_index = ?, is_active = ? WHERE id = ?",
    [platform, recognition, project, year, order_index, is_active, req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Award updated' });
  });
});

app.delete('/api/awards/:id', authenticateToken, (req, res) => {
  db.run("UPDATE awards SET is_active = 0 WHERE id = ?", [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Award deleted' });
  });
});

// Contact
app.get('/api/contact', (req, res) => {
  db.get("SELECT * FROM contact LIMIT 1", (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (row && row.social_links) {
      try { row.social_links = JSON.parse(row.social_links); } catch(e) {}
    }
    res.json(row);
  });
});

app.put('/api/contact', authenticateToken, (req, res) => {
  const { email, phone, address, social_links } = req.body;
  const socialStr = typeof social_links === 'string' ? social_links : JSON.stringify(social_links);

  db.run("UPDATE contact SET email = ?, phone = ?, address = ?, social_links = ?, updated_at = ? WHERE id = 1",
    [email, phone, address, socialStr, new Date().toISOString()], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Contact updated' });
  });
});

// Contact form submission
app.post('/api/contact/send', [
  body('name').notEmpty().trim(),
  body('email').isEmail().normalizeEmail(),
  body('subject').optional().trim(),
  body('message').notEmpty().trim()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { name, email, subject, message } = req.body;
  db.run("INSERT INTO messages (name, email, subject, message) VALUES (?, ?, ?, ?)",
    [name, email, subject || '', message], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Message sent successfully' });
  });
});

// Messages (admin only)
app.get('/api/messages', authenticateToken, (req, res) => {
  db.all("SELECT * FROM messages ORDER BY created_at DESC", (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.put('/api/messages/:id/read', authenticateToken, (req, res) => {
  db.run("UPDATE messages SET is_read = 1 WHERE id = ?", [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Message marked as read' });
  });
});

app.delete('/api/messages/:id', authenticateToken, (req, res) => {
  db.run("DELETE FROM messages WHERE id = ?", [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Message deleted' });
  });
});

// Settings
app.get('/api/settings', (req, res) => {
  db.all("SELECT key, value FROM settings", (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    const settings = {};
    rows.forEach(r => settings[r.key] = r.value);
    res.json(settings);
  });
});

app.put('/api/settings', authenticateToken, (req, res) => {
  const { key, value } = req.body;
  db.run("INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, ?)",
    [key, value, new Date().toISOString()], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Setting updated' });
  });
});

// ==================== PAGE ROUTES ====================

app.get('/', (req, res) => {
  res.render('index');
});

app.get('/admin', (req, res) => {
  res.render('admin');
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(PORT, () => {
  console.log('');
  console.log('==============================================================');
  console.log('  Studio 375 Clone Server');
  console.log('  Running on http://localhost:' + PORT);
  console.log('  Admin Panel: http://localhost:' + PORT + '/admin');
  console.log('==============================================================');
  console.log('');
});
