const { getDatabase } = require('../config/database');

async function run() {
  const db = await getDatabase();
  console.log('--- ALL NOTIFICATIONS ---');
  const stmt = db.prepare('SELECT * FROM notifications ORDER BY created_at DESC');
  while (stmt.step()) {
    console.log(stmt.getAsObject());
  }
  stmt.free();
}

run().catch(console.error);
