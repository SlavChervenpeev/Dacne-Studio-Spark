require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const flash = require('express-flash');
const methodOverride = require('method-override');
const expressLayouts = require('express-ejs-layouts');

const { getDatabase, saveDatabase } = require('./config/database');
const { setLocals } = require('./middleware/auth');
const User = require('./models/User');

const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layouts/main');

// Middleware
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));

// Session
app.use(session({
  secret: process.env.SESSION_SECRET || 'default-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

app.use(flash());
app.use(setLocals);

app.use((req, res, next) => {
  console.log(`[GLOBAL ROUTER] ${req.method} ${req.url}`);
  next();
});

// Routes
const publicRoutes = require('./routes/publicRoutes');
const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const adminRoutes = require('./routes/adminRoutes');
const chatbotRoutes = require('./routes/chatbotRoutes');
const costumeRoutes = require('./routes/costumeRoutes');

app.use('/', publicRoutes);
app.use('/auth', authRoutes);
app.use('/profile', profileRoutes);
app.use('/admin', adminRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/costume', costumeRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).render('layouts/main', {
    title: '404 — Страницата не е намерена',
    currentPage: '404',
    body: '<div class="error-page"><h1>404</h1><p>Страницата не е намерена.</p><a href="/" class="btn btn-primary">Към началото</a></div>'
  });
});

// Initialize database and start server
async function start() {
  try {
    const db = await getDatabase();

    // Run schema
    const schemaPath = path.join(__dirname, 'db', 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf-8');
    db.exec(schema);
    try {
      db.run('ALTER TABLE children ADD COLUMN avatar_url TEXT;');
    } catch (err) {
      // Column already exists
    }
    saveDatabase();

    // Seed admin user if not exists
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@sparkdance.bg';
    const adminExists = await User.findByEmail(adminEmail);
    if (!adminExists) {
      await User.create(
        adminEmail,
        process.env.ADMIN_PASSWORD || 'Admin123!',
        'Администратор',
        'admin'
      );
      console.log(`✅ Admin user created: ${adminEmail}`);
    }

    app.listen(PORT, () => {
      console.log(`🩰 Dance Studio Spark is running at http://localhost:${PORT}`);
      
      // Start notification background worker
      try {
        const { startReminderWorker } = require('./services/notificationService');
        startReminderWorker();
      } catch (workerErr) {
        console.error('Failed to start notification reminder worker:', workerErr);
      }
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
