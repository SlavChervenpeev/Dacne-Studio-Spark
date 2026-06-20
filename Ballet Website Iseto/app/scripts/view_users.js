const { getDatabase } = require('../config/database');

async function viewUsers() {
  try {
    const db = await getDatabase();
    const stmt = db.prepare('SELECT id, name, email, role FROM users');
    console.log('\n=== Потребители в базата данни ===');
    let count = 0;
    while (stmt.step()) {
      const user = stmt.getAsObject();
      console.log(`ID: ${user.id} | Име: ${user.name} | Email: ${user.email} | Роля: ${user.role}`);
      count++;
    }
    stmt.free();
    console.log(`Общо акаунти: ${count}\n`);
    process.exit(0);
  } catch (err) {
    console.error('Грешка при четене на базата данни:', err);
    process.exit(1);
  }
}

viewUsers();
