const sqlite = require('node:sqlite');

const Database = sqlite.Database ?? sqlite.DatabaseSync;

class NodeDatabase {
  constructor(filename) {
    this.database = new Database(filename);
    this.database.exec('PRAGMA journal_mode = WAL;');
    this.database.exec('PRAGMA foreign_keys = ON;');
  }

  async execAsync(sql) {
    this.database.exec(sql);
  }

  async runAsync(sql, params = []) {
    this.database.prepare(sql).run(...params);
  }

  async getAllAsync(sql, params = []) {
    return this.database.prepare(sql).all(...params);
  }

  async getFirstAsync(sql, params = []) {
    const row = this.database.prepare(sql).get(...params);
    return row ?? null;
  }

  async withTransactionAsync(task) {
    this.database.exec('BEGIN');
    try {
      await task();
      this.database.exec('COMMIT');
    } catch (error) {
      try {
        this.database.exec('ROLLBACK');
      } catch {
        // The transaction is already gone.
      }
      throw error;
    }
  }

  async closeAsync() {
    this.database.close();
  }
}

function openNodeDatabase(filename = ':memory:') {
  return new NodeDatabase(filename);
}

module.exports = { openNodeDatabase };
