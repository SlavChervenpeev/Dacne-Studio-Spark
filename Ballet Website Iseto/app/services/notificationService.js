const webPush = require('web-push');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');
const { getDatabase, saveDatabase } = require('../config/database');
const { sendTrainingReminderEmail } = require('../utils/email');

// 1. Initialize and manage VAPID Keys
const envPath = path.join(__dirname, '..', '.env');

// Make sure dotenv is loaded
dotenv.config({ path: envPath });

let vapidPublicKey = process.env.VAPID_PUBLIC_KEY;
let vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;

if (!vapidPublicKey || !vapidPrivateKey) {
  console.log('Generating new VAPID keys for Web Push...');
  const keys = webPush.generateVAPIDKeys();
  vapidPublicKey = keys.publicKey;
  vapidPrivateKey = keys.privateKey;

  // Append keys to .env file for persistence
  try {
    let envContent = '';
    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, 'utf8');
    }
    
    // Ensure newline
    if (envContent && !envContent.endsWith('\n')) {
      envContent += '\n';
    }
    
    envContent += `VAPID_PUBLIC_KEY=${vapidPublicKey}\nVAPID_PRIVATE_KEY=${vapidPrivateKey}\n`;
    fs.writeFileSync(envPath, envContent, 'utf8');
    console.log('✅ VAPID keys successfully saved to .env file.');
  } catch (err) {
    console.error('Error writing VAPID keys to .env:', err);
  }

  process.env.VAPID_PUBLIC_KEY = vapidPublicKey;
  process.env.VAPID_PRIVATE_KEY = vapidPrivateKey;
}

webPush.setVapidDetails(
  'mailto:admin@sparkdance.bg',
  vapidPublicKey,
  vapidPrivateKey
);

/**
 * Save user push subscription details
 */
async function subscribeUser(userId, subscription) {
  const db = await getDatabase();
  const { endpoint, keys } = subscription;
  if (!endpoint || !keys || !keys.p256dh || !keys.auth) {
    throw new Error('Невалиден абонамент за известия.');
  }

  // Insert or ignore / update if already exists
  db.run(
    `INSERT OR REPLACE INTO push_subscriptions (user_id, endpoint, p256dh, auth) 
     VALUES (?, ?, ?, ?)`,
    [userId, endpoint, keys.p256dh, keys.auth]
  );
  saveDatabase();
}

/**
 * Send Web Push Notification to a specific user
 */
async function sendPushNotification(userId, title, message) {
  const db = await getDatabase();
  const subscriptions = [];
  
  const stmt = db.prepare('SELECT * FROM push_subscriptions WHERE user_id = ?');
  stmt.bind([userId]);
  while (stmt.step()) {
    subscriptions.push(stmt.getAsObject());
  }
  stmt.free();

  const payload = JSON.stringify({
    title,
    body: message,
    icon: '/images/logo-badge.png', // Fallback icon path
    badge: '/images/logo-badge.png',
    data: {
      url: '/profile'
    }
  });

  const options = {
    TTL: 3600, // Time To Live: 1 hour
    urgency: 'high', // High priority for instant delivery on mobile devices
    headers: {
      'Urgency': 'high'
    }
  };

  const sendPromises = subscriptions.map(async (sub) => {
    const pushSub = {
      endpoint: sub.endpoint,
      keys: {
        p256dh: sub.p256dh,
        auth: sub.auth
      }
    };

    try {
      await webPush.sendNotification(pushSub, payload, options);
      console.log(`✉️ Web Push sent to User ${userId} at ${sub.endpoint.substring(0, 40)}...`);
    } catch (err) {
      // 404 (Not Found) or 410 (Gone) indicates the subscription has expired or is no longer valid
      if (err.statusCode === 410 || err.statusCode === 404) {
        console.log(`Removing expired subscription ID ${sub.id} for User ${userId}`);
        db.run('DELETE FROM push_subscriptions WHERE id = ?', [sub.id]);
        saveDatabase();
      } else {
        console.error(`Error sending push notification to User ${userId}:`, err);
      }
    }
  });

  await Promise.all(sendPromises);
}

/**
 * Helper to get day of week where Monday = 1, Sunday = 7
 */
function getDayOfWeekISO() {
  const day = new Date().getDay();
  return day === 0 ? 7 : day;
}

/**
 * Checks schedule and sends out reminders for classes starting in the next 2 hours
 */
async function checkAndSendReminders() {
  try {
    const db = await getDatabase();
    const currentDay = getDayOfWeekISO();
    
    // Get current time in local format "HH:MM"
    const now = new Date();
    const currentHours = String(now.getHours()).padStart(2, '0');
    const currentMinutes = String(now.getMinutes()).padStart(2, '0');
    const currentTimeStr = `${currentHours}:${currentMinutes}`;
    
    // Calculate time threshold (+2 hours from now)
    const targetTime = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    const targetHours = String(targetTime.getHours()).padStart(2, '0');
    const targetMinutes = String(targetTime.getMinutes()).padStart(2, '0');
    const targetTimeStr = `${targetHours}:${targetMinutes}`;
    
    console.log(`⏰ Notification worker checking: Day ${currentDay}, current time ${currentTimeStr}, looking up schedules before ${targetTimeStr}`);

    // Query schedules starting between now and 2 hours from now
    const schedules = [];
    const stmt = db.prepare(`
      SELECT * FROM group_schedules 
      WHERE day_of_week = ? 
        AND start_time >= ? 
        AND start_time <= ?
    `);
    stmt.bind([currentDay, currentTimeStr, targetTimeStr]);
    while (stmt.step()) {
      schedules.push(stmt.getAsObject());
    }
    stmt.free();

    if (schedules.length === 0) {
      console.log('No upcoming schedules in the next 2 hours.');
      return;
    }

    const todayDateStr = now.toISOString().split('T')[0];

    for (const schedule of schedules) {
      // Find children registered in this age group and their parents
      const children = [];
      const childStmt = db.prepare(`
        SELECT c.id as child_id, c.name as child_name, c.age_group,
               u.id as parent_id, u.email as parent_email, u.name as parent_name
        FROM children c
        JOIN users u ON c.parent_id = u.id
        WHERE c.age_group = ?
      `);
      childStmt.bind([schedule.age_group]);
      while (childStmt.step()) {
        children.push(childStmt.getAsObject());
      }
      childStmt.free();

      const sendPromises = children.map(async (child) => {
        // Check if reminder was already sent today for this schedule
        const logStmt = db.prepare(`
          SELECT id FROM sent_notifications_log 
          WHERE user_id = ? AND schedule_id = ? AND sent_date = ?
        `);
        logStmt.bind([child.parent_id, schedule.id, todayDateStr]);
        const alreadySent = logStmt.step();
        logStmt.free();

        if (alreadySent) {
          return; // Skip
        }

        console.log(`🔔 Sending reminder to Parent ${child.parent_email} for ${child.child_name}'s class at ${schedule.start_time}`);

        const title = `Предстояща тренировка на ${child.child_name}!`;
        const message = `Напомняне: ${child.child_name} има тренировка днес от ${schedule.start_time} ч. в група "${schedule.age_group} години".`;

        // 1. Create In-App Notification
        db.run(
          'INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)',
          [child.parent_id, title, message]
        );

        // 2. Send Web Push Notification
        await sendPushNotification(child.parent_id, title, message);

        // 3. Log in sent log
        db.run(
          'INSERT INTO sent_notifications_log (user_id, schedule_id, sent_date) VALUES (?, ?, ?)',
          [child.parent_id, schedule.id, todayDateStr]
        );
      });

      await Promise.all(sendPromises);
      saveDatabase();
    }
  } catch (err) {
    console.error('Error in checkAndSendReminders worker:', err);
  }
}

// Start the check interval (runs every 5 minutes in production)
// For local testing, we also trigger it once on startup.
function startReminderWorker() {
  console.log('🤖 Notification Reminder Engine initialized.');
  // Check every 5 minutes
  setInterval(checkAndSendReminders, 5 * 60 * 1000);
  // Initial check after 10 seconds delay to let server boot up
  setTimeout(checkAndSendReminders, 10000);
}

module.exports = {
  vapidPublicKey,
  subscribeUser,
  sendPushNotification,
  checkAndSendReminders,
  startReminderWorker
};
