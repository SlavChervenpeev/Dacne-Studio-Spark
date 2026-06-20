const { getDatabase, saveDatabase } = require('../config/database');

class Dance {
  static async getAll() {
    const db = await getDatabase();
    const results = [];
    const stmt = db.prepare('SELECT * FROM dances ORDER BY event_date DESC');
    while (stmt.step()) {
      results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
  }

  static async findById(id) {
    const db = await getDatabase();
    const stmt = db.prepare('SELECT * FROM dances WHERE id = ?');
    stmt.bind([id]);
    if (stmt.step()) {
      const row = stmt.getAsObject();
      stmt.free();
      return row;
    }
    stmt.free();
    return null;
  }

  static async create(name, description, eventDate) {
    const db = await getDatabase();
    db.run('INSERT INTO dances (name, description, event_date) VALUES (?, ?, ?)',
      [name, description, eventDate]);
    saveDatabase();
    return db.exec('SELECT last_insert_rowid() as id')[0].values[0][0];
  }

  static async delete(id) {
    const db = await getDatabase();
    db.run('DELETE FROM dances WHERE id = ?', [id]);
    saveDatabase();
  }

  static async getByChildId(childId) {
    const db = await getDatabase();
    const results = [];
    const stmt = db.prepare(`
      SELECT d.* FROM dances d
      JOIN child_dances cd ON d.id = cd.dance_id
      WHERE cd.child_id = ?
      ORDER BY d.event_date DESC
    `);
    stmt.bind([childId]);
    while (stmt.step()) {
      results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
  }

  static async addChildToDance(childId, danceId) {
    const db = await getDatabase();
    try {
      db.run('INSERT OR IGNORE INTO child_dances (child_id, dance_id) VALUES (?, ?)',
        [childId, danceId]);
      saveDatabase();
    } catch (e) {
      // Already assigned — ignore
    }
  }

  static async removeChildFromDance(childId, danceId) {
    const db = await getDatabase();
    db.run('DELETE FROM child_dances WHERE child_id = ? AND dance_id = ?',
      [childId, danceId]);
    saveDatabase();
  }
}

module.exports = Dance;
