function isAuthenticated(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  req.flash('error', 'Моля, влезте в акаунта си.');
  res.redirect('/auth/login');
}

function isAdmin(req, res, next) {
  if (req.session && req.session.userRole === 'admin') {
    return next();
  }
  req.flash('error', 'Нямате администраторски достъп.');
  res.redirect('/');
}

const { getDatabase } = require('../config/database');

async function setLocals(req, res, next) {
  res.locals.isLoggedIn = !!(req.session && req.session.userId);
  res.locals.userName = req.session ? req.session.userName : null;
  res.locals.userRole = req.session ? req.session.userRole : null;
  res.locals.userId = req.session ? req.session.userId : null;
  res.locals.messages = {
    success: req.flash('success'),
    error: req.flash('error')
  };
  
  res.locals.unreadNotificationsCount = 0;
  if (res.locals.isLoggedIn) {
    try {
      const db = await getDatabase();
      const stmt = db.prepare('SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0');
      stmt.bind([req.session.userId]);
      if (stmt.step()) {
        res.locals.unreadNotificationsCount = stmt.getAsObject().count;
      }
      stmt.free();
    } catch (err) {
      console.error('Error fetching unread count for navbar:', err);
    }
  }
  
  next();
}

module.exports = { isAuthenticated, isAdmin, setLocals };
