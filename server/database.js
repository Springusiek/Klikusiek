const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'klikus.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS saves (
    user_id INTEGER PRIMARY KEY,
    clicks REAL DEFAULT 0,
    multiplier INTEGER DEFAULT 1,
    owned_upgrades TEXT DEFAULT '[]',
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

module.exports = db;