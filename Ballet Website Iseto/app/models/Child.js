const { getDatabase, saveDatabase } = require('../config/database');

class Child {
  static async findByParentId(parentId) {
    const db = await getDatabase();
    const results = [];
    const stmt = db.prepare('SELECT * FROM children WHERE parent_id = ? ORDER BY name');
    stmt.bind([parentId]);
    while (stmt.step()) {
      results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
  }

  static async findById(id) {
    const db = await getDatabase();
    const stmt = db.prepare('SELECT * FROM children WHERE id = ?');
    stmt.bind([id]);
    if (stmt.step()) {
      const row = stmt.getAsObject();
      stmt.free();
      return row;
    }
    stmt.free();
    return null;
  }

  static async create(parentId, name, birthDate, ageGroup) {
    const db = await getDatabase();
    db.run('INSERT INTO children (parent_id, name, birth_date, age_group) VALUES (?, ?, ?, ?)',
      [parentId, name, birthDate, ageGroup]);
    saveDatabase();
    return db.exec('SELECT last_insert_rowid() as id')[0].values[0][0];
  }

  static async delete(id) {
    const db = await getDatabase();
    db.run('DELETE FROM children WHERE id = ?', [id]);
    saveDatabase();
  }

  static async getAll() {
    const db = await getDatabase();
    const results = [];
    const stmt = db.prepare(`
      SELECT c.*, u.name as parent_name, u.email as parent_email
      FROM children c
      JOIN users u ON c.parent_id = u.id
      ORDER BY c.name
    `);
    while (stmt.step()) {
      results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
  }

  static async updateAvatar(id, avatarUrl) {
    const db = await getDatabase();
    db.run('UPDATE children SET avatar_url = ? WHERE id = ?', [avatarUrl, id]);
    saveDatabase();
  }
}

module.exports = Child;
