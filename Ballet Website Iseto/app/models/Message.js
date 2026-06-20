const { getDatabase, saveDatabase } = require('../config/database');

class Message {
  static async create(name, email, message) {
    const db = await getDatabase();
    db.run(
      'INSERT INTO contact_messages (name, email, message, status) VALUES (?, ?, ?, ?)',
      [name, email, message, 'new']
    );
    saveDatabase();
  }

  static async getAll() {
    const db = await getDatabase();
    const stmt = db.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC');
    const messages = [];
    while (stmt.step()) {
      messages.push(stmt.getAsObject());
    }
    stmt.free();
    return messages;
  }

  static async markAsRead(id) {
    const db = await getDatabase();
    db.run("UPDATE contact_messages SET status = 'read' WHERE id = ?", [id]);
    saveDatabase();
  }

  static async delete(id) {
    const db = await getDatabase();
    db.run("DELETE FROM contact_messages WHERE id = ?", [id]);
    saveDatabase();
  }
}

module.exports = Message;
