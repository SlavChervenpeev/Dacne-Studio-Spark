const { getDatabase, saveDatabase } = require('../config/database');
const { checkAndSendReminders } = require('../services/notificationService');

async function run() {
  console.log('🔄 Подготовка на бърз тест за известия...');
  const db = await getDatabase();
  
  // 1. Изчисляваме време след 30 минути спрямо текущия час на вашия компютър
  const now = new Date();
  const testTime = new Date(now.getTime() + 30 * 60 * 1000);
  const hours = String(testTime.getHours()).padStart(2, '0');
  const minutes = String(testTime.getMinutes()).padStart(2, '0');
  const testTimeStr = `${hours}:${minutes}`;
  
  const currentDay = now.getDay() === 0 ? 7 : now.getDay();
  
  console.log(`⏰ Променяме временно графика за група "3-7" (петък) да започва след малко: в ${testTimeStr} ч.`);
  
  // 2. Обновяваме деня и часа на репетицията
  db.run(
    'UPDATE group_schedules SET day_of_week = ?, start_time = ? WHERE id = 7',
    [currentDay, testTimeStr]
  );
  
  // Изчистваме старите логове за изпратени известия, за да не ги блокира анти-спам системата
  db.run('DELETE FROM sent_notifications_log');
  saveDatabase();
  
  console.log('🔔 Стартираме проверка на нотификационния инджин...');
  await checkAndSendReminders();
  
  // 3. Възстановяваме оригиналния час след 5 секунди
  setTimeout(() => {
    console.log('♻️ Възстановяваме оригиналните часове в базата данни...');
    db.run(
      "UPDATE group_schedules SET day_of_week = 5, start_time = '17:30' WHERE id = 7"
    );
    saveDatabase();
    console.log('✅ Готово! Базата данни е възстановена в оригинален вид.');
    process.exit(0);
  }, 5000);
}

run().catch(console.error);
