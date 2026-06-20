const { getDatabase } = require('../config/database');

async function run() {
  const db = await getDatabase();
  console.log('--- ALL PUSH SUBSCRIPTIONS ---');
  const stmt = db.prepare('SELECT * FROM push_subscriptions');
  let count = 0;
  while (stmt.step()) {
    console.log(stmt.getAsObject());
    count++;
  }
  stmt.free();
  console.log(`Total active subscriptions: ${count}`);
}

run().catch(console.error);
