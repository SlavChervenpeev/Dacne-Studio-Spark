const { getDatabase } = require('./config/database');

async function listUsers() {
  try {
    const db = await getDatabase();
    
    // Prepare and run select query
    const stmt = db.prepare('SELECT id, email, name, role, created_at FROM users ORDER BY id DESC');
    
    console.log('\n=== РЕГИСТРИРАНИ ПОТРЕБИТЕЛИ (ОТ НАЙ-НОВИТЕ КЪМ НАЙ-СТАРИТЕ) ===');
    console.log('ID | Имейл | Име | Роля | Дата на създаване');
    console.log('------------------------------------------------------------');
    
    let count = 0;
    while (stmt.step()) {
      const user = stmt.getAsObject();
      console.log(`${user.id} | ${user.email} | ${user.name} | ${user.role} | ${user.created_at}`);
      count++;
    }
    stmt.free();
    
    console.log(`------------------------------------------------------------`);
    console.log(`Общо намерени потребители: ${count}\n`);
    
  } catch (error) {
    console.error('Грешка при четене на потребителите:', error);
  }
}

listUsers();
