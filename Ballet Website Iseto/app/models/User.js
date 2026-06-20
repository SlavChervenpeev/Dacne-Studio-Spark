const { getDatabase, saveDatabase } = require('../config/database');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

class User {
  static async findByEmail(email) {
    const db = await getDatabase();
    const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
    stmt.bind([email]);
    if (stmt.step()) {
      const row = stmt.getAsObject();
      stmt.free();
      return row;
    }
    stmt.free();
    return null;
  }

  static async findById(id) {
    const db = await getDatabase();
    const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
    stmt.bind([id]);
    if (stmt.step()) {
      const row = stmt.getAsObject();
      stmt.free();
      return row;
    }
    stmt.free();
    return null;
  }

  static async create(email, password, name, role = 'parent') {
    const db = await getDatabase();
    const hash = await bcrypt.hash(password, 12);
    db.run('INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?)',
      [email, hash, name, role]);
    saveDatabase();
    return db.exec('SELECT last_insert_rowid() as id')[0].values[0][0];
  }

  static async verifyPassword(plainPassword, hash) {
    return bcrypt.compare(plainPassword, hash);
  }

  // --- Password Reset ---

  static async createResetToken(email) {
    const db = await getDatabase();
    const token = crypto.randomBytes(32).toString('hex');
    // Token expires in 1 hour
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    // Invalidate any previous tokens for this email
    db.run('UPDATE password_resets SET used = 1 WHERE email = ? AND used = 0', [email]);
    db.run('INSERT INTO password_resets (email, token, expires_at) VALUES (?, ?, ?)',
      [email, token, expiresAt]);
    saveDatabase();
    return token;
  }

  static async findByResetToken(token) {
    const db = await getDatabase();
    const stmt = db.prepare(
      'SELECT * FROM password_resets WHERE token = ? AND used = 0 AND expires_at > datetime(\'now\')'
    );
    stmt.bind([token]);
    if (stmt.step()) {
      const row = stmt.getAsObject();
      stmt.free();
      return row;
    }
    stmt.free();
    return null;
  }

  static async updatePassword(email, newPassword) {
    const db = await getDatabase();
    const hash = await bcrypt.hash(newPassword, 12);
    db.run('UPDATE users SET password_hash = ? WHERE email = ?', [hash, email]);
    saveDatabase();
  }

  static async invalidateResetToken(token) {
    const db = await getDatabase();
    db.run('UPDATE password_resets SET used = 1 WHERE token = ?', [token]);
    saveDatabase();
  }
}

module.exports = User;

