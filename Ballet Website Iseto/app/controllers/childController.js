const Child = require('../models/Child');
const Dance = require('../models/Dance');
const { getDatabase } = require('../config/database');
const notificationService = require('../services/notificationService');

exports.getChildDetail = async (req, res) => {
  try {
    const child = await Child.findById(req.params.id);
    if (!child) {
      req.flash('error', 'Детето не беше намерено.');
      return res.redirect('/profile');
    }

    // Check access: parent owns the child OR user is admin
    if (child.parent_id !== req.session.userId && req.session.userRole !== 'admin') {
      req.flash('error', 'Нямате достъп до това дете.');
      return res.redirect('/profile');
    }

    const db = await getDatabase();

    // Get weekly schedules for this child's age group
    const schedules = [];
    const stmt = db.prepare('SELECT * FROM group_schedules WHERE age_group = ? ORDER BY day_of_week');
    stmt.bind([child.age_group]);
    while (stmt.step()) {
      schedules.push(stmt.getAsObject());
    }
    stmt.free();

    const dances = await Dance.getByChildId(child.id);
    const allDances = await Dance.getAll();

    res.render('profile/childDetail', {
      title: `${child.name} — Детайли`,
      currentPage: 'profile',
      child,
      schedules,
      dances,
      allDances,
      userId: req.session.userId,
      userRole: req.session.userRole,
      vapidPublicKey: notificationService.vapidPublicKey
    });
  } catch (err) {
    console.error('Child detail error:', err);
    req.flash('error', 'Грешка при зареждане.');
    res.redirect('/profile');
  }
};

// Avatar upload handling configuration
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const uploadDir = path.join(__dirname, '..', 'public', 'uploads', 'avatars');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const filename = `avatar-${req.params.id}-${Date.now()}${ext}`;
    cb(null, filename);
  }
});

const fileFilter = (req, file, cb) => {
  const filetypes = /jpeg|jpg|png|webp|gif/;
  const mimetype = filetypes.test(file.mimetype);
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());

  if (mimetype && extname) {
    return cb(null, true);
  }
  cb(new Error('Разрешени са само изображения (jpg, jpeg, png, webp, gif)!'));
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 3 * 1024 * 1024 }, // 3MB limit
  fileFilter: fileFilter
}).single('avatar');

exports.uploadAvatar = (req, res) => {
  upload(req, res, async (err) => {
    if (err) {
      req.flash('error', err.message || 'Грешка при качване на снимката.');
      return res.redirect(`/profile/child/${req.params.id}`);
    }

    try {
      const child = await Child.findById(req.params.id);
      if (!child) {
        req.flash('error', 'Детето не беше намерено.');
        return res.redirect('/profile');
      }

      // Check access: parent owns the child OR user is admin
      if (child.parent_id !== req.session.userId && req.session.userRole !== 'admin') {
        req.flash('error', 'Нямате достъп до това дете.');
        return res.redirect('/profile');
      }

      if (!req.file) {
        req.flash('error', 'Моля, изберете изображение.');
        return res.redirect(`/profile/child/${child.id}`);
      }

      // Delete old avatar if exists
      if (child.avatar_url) {
        const oldPath = path.join(__dirname, '..', 'public', child.avatar_url);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }

      // Save new avatar path
      const avatarUrl = `/uploads/avatars/${req.file.filename}`;
      await Child.updateAvatar(child.id, avatarUrl);

      req.flash('success', 'Снимката беше качена успешно!');
      res.redirect(`/profile/child/${child.id}`);
    } catch (dbErr) {
      console.error('Database update avatar error:', dbErr);
      req.flash('error', 'Грешка при запис на снимката.');
      res.redirect(`/profile/child/${req.params.id}`);
    }
  });
};


