-- Database Schema for Dance Studio Spark

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'parent' CHECK(role IN ('parent', 'admin')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS password_resets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  token TEXT UNIQUE NOT NULL,
  expires_at DATETIME NOT NULL,
  used INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS children (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  parent_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  birth_date TEXT,
  age_group TEXT CHECK(age_group IN ('3-7', '7-11', '16+')),
  avatar_url TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (parent_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS dances (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  event_date TEXT
);

CREATE TABLE IF NOT EXISTS child_dances (
  child_id INTEGER NOT NULL,
  dance_id INTEGER NOT NULL,
  PRIMARY KEY (child_id, dance_id),
  FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE,
  FOREIGN KEY (dance_id) REFERENCES dances(id) ON DELETE CASCADE
);

-- Weekly Training Schedule Table
CREATE TABLE IF NOT EXISTS group_schedules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  age_group TEXT NOT NULL CHECK(age_group IN ('3-7', '7-11', '16+')),
  day_of_week INTEGER NOT NULL, -- 1 = Monday, 2 = Tuesday, ..., 7 = Sunday
  start_time TEXT NOT NULL,      -- e.g. "17:30"
  end_time TEXT NOT NULL         -- e.g. "18:30"
);

-- In-App Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read INTEGER DEFAULT 0 CHECK(is_read IN (0, 1)),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Sent Notifications Log (Anti-spam log)
CREATE TABLE IF NOT EXISTS sent_notifications_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  schedule_id INTEGER NOT NULL,
  sent_date TEXT NOT NULL, -- Format "YYYY-MM-DD"
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (schedule_id) REFERENCES group_schedules(id) ON DELETE CASCADE,
  UNIQUE(user_id, schedule_id, sent_date)
);

-- Web Push Subscriptions for Push API
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  endpoint TEXT UNIQUE NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Seed: Default Weekly Schedules
-- 1 = Monday, 2 = Tuesday, 3 = Wednesday, 4 = Thursday, 5 = Friday
INSERT OR IGNORE INTO group_schedules (id, age_group, day_of_week, start_time, end_time) VALUES
  -- Monday
  (1, '3-7', 1, '17:30', '18:30'),
  (2, '7-11', 1, '18:30', '20:00'),
  -- Tuesday
  (3, '16+', 2, '18:30', '20:00'),
  -- Wednesday
  (4, '3-7', 3, '17:30', '18:30'),
  (5, '7-11', 3, '18:30', '20:00'),
  -- Thursday
  (6, '16+', 4, '18:30', '20:00'),
  -- Friday
  (7, '3-7', 5, '17:30', '18:30'),
  (8, '7-11', 5, '18:30', '20:00');

-- Bulletins (Announcements) Table
CREATE TABLE IF NOT EXISTS bulletins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  target_group TEXT NOT NULL CHECK(target_group IN ('all', '3-7', '7-11', '16+')),
  is_pinned INTEGER DEFAULT 0 CHECK(is_pinned IN (0, 1)),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Contact Form Messages
CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'new' CHECK(status IN ('new', 'read', 'archived')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
