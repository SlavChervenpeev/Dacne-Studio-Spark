const { getDatabase } = require('../config/database');

async function run() {
  const db = await getDatabase();
  console.log('--- ALL USERS ---');
  const stmt1 = db.prepare('SELECT * FROM users');
  while (stmt1.step()) {
    console.log(stmt1.getAsObject());
  }
  stmt1.free();

  console.log('--- ALL CHILDREN ---');
  const stmt2 = db.prepare('SELECT * FROM children');
  while (stmt2.step()) {
    console.log(stmt2.getAsObject());
  }
  stmt2.free();
}

run().catch(console.error);
