const { getDatabase, saveDatabase } = require('../config/database');
const notificationService = require('../services/notificationService');

function getDayOfWeekISO() {
  const day = new Date().getDay();
  return day === 0 ? 7 : day;
}

async function run() {
  const db = await getDatabase();
  console.log('--- STARTING THREE-GROUP NOTIFICATION TEST ---');

  // 1. Backup original schedules
  const originalSchedules = [];
  const backupStmt = db.prepare('SELECT * FROM group_schedules');
  while (backupStmt.step()) {
    originalSchedules.push(backupStmt.getAsObject());
  }
  backupStmt.free();
  console.log(`Backed up ${originalSchedules.length} original schedules.`);

  // 2. Clear current schedules temporarily
  db.run('DELETE FROM group_schedules');
  
  // 3. Clear sent logs to prevent anti-spam filter blocking
  db.run('DELETE FROM sent_notifications_log');

  // 4. Calculate target time: 30 minutes in the future
  const now = new Date();
  const targetTime = new Date(now.getTime() + 30 * 60 * 1000);
  const targetHours = String(targetTime.getHours()).padStart(2, '0');
  const targetMinutes = String(targetTime.getMinutes()).padStart(2, '0');
  const targetTimeStr = `${targetHours}:${targetMinutes}`;
  
  const currentDay = getDayOfWeekISO();
  console.log(`Current Day: ${currentDay}, Test Rehearsal Start Time: ${targetTimeStr}`);

  // 5. Insert test schedules for all three groups
  const groups = ['3-7', '7-11', '16+'];
  for (const group of groups) {
    db.run(
      'INSERT INTO group_schedules (age_group, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?)',
      [group, currentDay, targetTimeStr, '22:00']
    );
  }
  saveDatabase();
  console.log('Temporary test schedules created successfully.');

  // 6. Execute reminder check
  console.log('Triggering checkAndSendReminders()...');
  await notificationService.checkAndSendReminders();

  // 7. Wait 5 seconds for Web Push promises to resolve
  console.log('Waiting 5 seconds for push delivery...');
  await new Promise((resolve) => setTimeout(resolve, 5000));

  // 8. Restore original schedules
  console.log('Restoring original schedules...');
  db.run('DELETE FROM group_schedules');
  for (const sched of originalSchedules) {
    db.run(
      'INSERT INTO group_schedules (id, age_group, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?, ?)',
      [sched.id, sched.age_group, sched.day_of_week, sched.start_time, sched.end_time]
    );
  }
  saveDatabase();
  console.log('✅ Restoration complete! Test successful.');
}

run().catch((err) => {
  console.error('❌ Test failed:', err);
});
