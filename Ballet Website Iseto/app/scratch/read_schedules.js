const { getDatabase } = require('../config/database');

async function run() {
  const db = await getDatabase();
  console.log('--- ALL SCHEDULES ---');
  const stmt = db.prepare('SELECT * FROM group_schedules');
  while (stmt.step()) {
    console.log(stmt.getAsObject());
  }
  stmt.free();
}

run().catch(console.error);
