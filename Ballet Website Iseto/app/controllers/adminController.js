const Child = require('../models/Child');
const Dance = require('../models/Dance');
const Message = require('../models/Message');
const { getDatabase, saveDatabase } = require('../config/database');
const notificationService = require('../services/notificationService');

exports.getDashboard = async (req, res) => {
  try {
    const children = await Child.getAll();
    const dances = await Dance.getAll();
    const contactMessages = await Message.getAll();
    const db = await getDatabase();

    const bulletins = [];
    const stmt = db.prepare('SELECT * FROM bulletins ORDER BY created_at DESC');
    while (stmt.step()) {
      bulletins.push(stmt.getAsObject());
    }
    stmt.free();

    res.render('admin/dashboard', {
      title: 'Админ панел — Dance Studio Spark',
      currentPage: 'admin',
      children,
      dances,
      bulletins,
      contactMessages
    });
  } catch (err) {
    console.error('Admin dashboard error:', err);
    req.flash('error', 'Грешка при зареждане на панела.');
    res.redirect('/');
  }
};

exports.addDance = async (req, res) => {
  try {
    const { name, description, eventDate } = req.body;
    if (!name) {
      req.flash('error', 'Името на танца е задължително.');
      return res.redirect('/admin');
    }
    await Dance.create(name, description || '', eventDate || null);
    req.flash('success', `Танцът "${name}" беше добавен.`);
    res.redirect('/admin');
  } catch (err) {
    console.error('Add dance error:', err);
    req.flash('error', 'Грешка при добавяне на танц.');
    res.redirect('/admin');
  }
};

exports.deleteDance = async (req, res) => {
  try {
    await Dance.delete(req.params.id);
    req.flash('success', 'Танцът е премахнат.');
    res.redirect('/admin');
  } catch (err) {
    console.error('Delete dance error:', err);
    req.flash('error', 'Грешка при премахване на танц.');
    res.redirect('/admin');
  }
};

exports.assignDance = async (req, res) => {
  try {
    const { childId, danceId } = req.body;
    await Dance.addChildToDance(parseInt(childId), parseInt(danceId));
    req.flash('success', 'Танцът е присвоен на детето.');
    res.redirect(`/profile/child/${childId}`);
  } catch (err) {
    console.error('Assign dance error:', err);
    req.flash('error', 'Грешка при присвояване.');
    res.redirect('/admin');
  }
};

exports.removeDanceFromChild = async (req, res) => {
  try {
    const { childId, danceId } = req.body;
    await Dance.removeChildFromDance(parseInt(childId), parseInt(danceId));
    req.flash('success', 'Танцът е премахнат от детето.');
    res.redirect(`/profile/child/${childId}`);
  } catch (err) {
    console.error('Remove dance error:', err);
    req.flash('error', 'Грешка при премахване.');
    res.redirect('/admin');
  }
};

exports.addBulletin = async (req, res) => {
  try {
    const { title, content, targetGroup, isPinned } = req.body;
    if (!title || !content || !targetGroup) {
      req.flash('error', 'Всички полета (Заглавие, Съдържание, Група) са задължителни.');
      return res.redirect('/admin');
    }

    const pinnedVal = isPinned === 'on' || isPinned === '1' || isPinned === true ? 1 : 0;
    const db = await getDatabase();

    db.run(
      'INSERT INTO bulletins (title, content, target_group, is_pinned) VALUES (?, ?, ?, ?)',
      [title, content, targetGroup, pinnedVal]
    );
    saveDatabase();

    // 🔔 Send automatic notifications to targeted parents
    let usersToNotify = [];
    if (targetGroup === 'all') {
      const userStmt = db.prepare('SELECT id FROM users WHERE role = \'parent\'');
      while (userStmt.step()) {
        usersToNotify.push(userStmt.getAsObject().id);
      }
      userStmt.free();
    } else {
      const userStmt = db.prepare(`
        SELECT DISTINCT parent_id as id FROM children WHERE age_group = ?
      `);
      userStmt.bind([targetGroup]);
      while (userStmt.step()) {
        usersToNotify.push(userStmt.getAsObject().id);
      }
      userStmt.free();
    }

    const notifTitle = `Ново съобщение: ${title}`;
    const notifMessage = content.length > 100 ? content.substring(0, 97) + '...' : content;

    const notifyPromises = usersToNotify.map(async (userId) => {
      // 1. In-app notification
      db.run(
        'INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)',
        [userId, notifTitle, notifMessage]
      );
      
      // 2. Web Push notification
      try {
        await notificationService.sendPushNotification(userId, notifTitle, notifMessage);
      } catch (err) {
        console.error(`Error sending push notification to user ${userId}:`, err);
      }
    });

    await Promise.all(notifyPromises);
    saveDatabase();

    req.flash('success', 'Съобщението беше добавено и известията бяха изпратени!');
    res.redirect('/admin');
  } catch (err) {
    console.error('Add bulletin error:', err);
    req.flash('error', 'Грешка при добавяне на съобщение.');
    res.redirect('/admin');
  }
};

exports.deleteBulletin = async (req, res) => {
  try {
    const db = await getDatabase();
    db.run('DELETE FROM bulletins WHERE id = ?', [req.params.id]);
    saveDatabase();
    req.flash('success', 'Съобщението беше изтрито.');
    res.redirect('/admin');
  } catch (err) {
    console.error('Delete bulletin error:', err);
    req.flash('error', 'Грешка при изтриване на съобщение.');
    res.redirect('/admin');
  }
};

exports.markMessageRead = async (req, res) => {
  try {
    await Message.markAsRead(req.params.id);
    req.flash('success', 'Съобщението е отбелязано като прочетено.');
    res.redirect('/admin');
  } catch (err) {
    console.error('Mark message read error:', err);
    req.flash('error', 'Възникна грешка.');
    res.redirect('/admin');
  }
};

exports.deleteMessage = async (req, res) => {
  try {
    await Message.delete(req.params.id);
    req.flash('success', 'Съобщението е изтрито успешно.');
    res.redirect('/admin');
  } catch (err) {
    console.error('Delete message error:', err);
    req.flash('error', 'Възникна грешка при изтриване на съобщението.');
    res.redirect('/admin');
  }
};
