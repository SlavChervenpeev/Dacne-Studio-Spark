const Child = require('../models/Child');
const User = require('../models/User');

exports.getProfile = async (req, res) => {
  try {
    const children = await Child.findByParentId(req.session.userId);
    const user = await User.findById(req.session.userId);
    const { getDatabase } = require('../config/database');
    const db = await getDatabase();

    // Collect all unique age groups of parent's children
    const ageGroups = [...new Set(children.map(c => c.age_group))];

    // Build SQL query to fetch bulletins
    let query = 'SELECT * FROM bulletins WHERE target_group = \'all\'';
    const params = [];

    if (ageGroups.length > 0) {
      const placeholders = ageGroups.map(() => '?').join(', ');
      query += ` OR target_group IN (${placeholders})`;
      params.push(...ageGroups);
    }

    query += ' ORDER BY is_pinned DESC, created_at DESC';

    const bulletins = [];
    const stmt = db.prepare(query);
    if (params.length > 0) {
      stmt.bind(params);
    }
    while (stmt.step()) {
      bulletins.push(stmt.getAsObject());
    }
    stmt.free();

    res.render('profile/index', {
      title: 'Моят профил — Dance Studio Spark',
      currentPage: 'profile',
      children,
      bulletins,
      user
    });
  } catch (err) {
    console.error('Profile error:', err);
    req.flash('error', 'Грешка при зареждане на профила.');
    res.redirect('/');
  }
};

exports.getAddChild = (req, res) => {
  res.render('profile/addChild', {
    title: 'Добави дете — Dance Studio Spark',
    currentPage: 'profile'
  });
};

exports.postAddChild = async (req, res) => {
  try {
    const { name, birthDate, ageGroup } = req.body;

    if (!name || !ageGroup) {
      req.flash('error', 'Име и възрастова група са задължителни.');
      return res.redirect('/profile/add-child');
    }

    await Child.create(req.session.userId, name, birthDate || null, ageGroup);
    req.flash('success', `${name} беше добавено успешно!`);
    res.redirect('/profile');
  } catch (err) {
    console.error('Add child error:', err);
    req.flash('error', 'Грешка при добавяне на дете.');
    res.redirect('/profile/add-child');
  }
};

exports.deleteChild = async (req, res) => {
  try {
    const child = await Child.findById(req.params.id);
    if (!child || (child.parent_id !== req.session.userId && req.session.userRole !== 'admin')) {
      req.flash('error', 'Нямате достъп до това дете.');
      return res.redirect('/profile');
    }
    await Child.delete(req.params.id);
    req.flash('success', 'Детето беше премахнато.');
    if (req.session.userRole === 'admin') {
      res.redirect('/admin');
    } else {
      res.redirect('/profile');
    }
  } catch (err) {
    console.error('Delete child error:', err);
    req.flash('error', 'Грешка при премахване.');
    res.redirect('/profile');
  }
};

// Web Push Subscription & Notifications Controllers
const notificationService = require('../services/notificationService');
const { getDatabase, saveDatabase } = require('../config/database');

exports.postSubscribe = async (req, res) => {
  try {
    const subscription = req.body;
    await notificationService.subscribeUser(req.session.userId, subscription);
    res.json({ success: true });
  } catch (err) {
    console.error('Subscription error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.postSendTestPush = async (req, res) => {
  try {
    const title = 'Тестово напомняне 🩰';
    const message = 'Здравейте! Вашето уеб push известие от Dance Studio Spark работи отлично на вашето устройство.';
    
    // Add to internal notifications log
    const db = await getDatabase();
    db.run(
      'INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)',
      [req.session.userId, title, message]
    );
    saveDatabase();

    // Trigger push notification
    await notificationService.sendPushNotification(req.session.userId, title, message);

    res.json({ success: true });
  } catch (err) {
    console.error('Send test push error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.getNotifications = async (req, res) => {
  try {
    const db = await getDatabase();
    const notifications = [];
    
    // 1. Fetch current notifications (so we render their state correctly on first load)
    const stmt = db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC');
    stmt.bind([req.session.userId]);
    while (stmt.step()) {
      notifications.push(stmt.getAsObject());
    }
    stmt.free();

    // 2. Automatically mark all unread notifications as read in the database
    db.run(
      'UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0',
      [req.session.userId]
    );
    saveDatabase();

    // 3. Clear the navbar badge for the current render response
    res.locals.unreadNotificationsCount = 0;

    res.render('profile/notifications', {
      title: 'Известия — Dance Studio Spark',
      currentPage: 'notifications',
      notifications
    });
  } catch (err) {
    console.error('Get notifications error:', err);
    req.flash('error', 'Грешка при зареждане на известията.');
    res.redirect('/profile');
  }
};

exports.postMarkAsRead = async (req, res) => {
  try {
    const db = await getDatabase();
    db.run(
      'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
      [req.params.id, req.session.userId]
    );
    saveDatabase();
    res.json({ success: true });
  } catch (err) {
    console.error('Mark as read error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
};
