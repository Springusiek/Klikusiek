const bcrypt = require('bcrypt');
const db = require('./database');

const SALT_ROUNDS = 10;

async function register(username, password) {
  if (!username || !password) throw new Error('Wypełnij wszystkie pola!');
  if (username.length < 3) throw new Error('Nazwa musi mieć min. 3 znaki!');
  if (password.length < 4) throw new Error('Hasło musi mieć min. 4 znaki!');

  const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (exists) throw new Error('Ta nazwa jest już zajęta!');

  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  const result = db.prepare('INSERT INTO users (username, password) VALUES (?, ?)').run(username, hash);

  db.prepare('INSERT INTO saves (user_id) VALUES (?)').run(result.lastInsertRowid);

  return { id: result.lastInsertRowid, username };
}

async function login(username, password) {
  if (!username || !password) throw new Error('Wypełnij wszystkie pola!');

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user) throw new Error('Nie ma takiego gracza!');

  const match = await bcrypt.compare(password, user.password);
  if (!match) throw new Error('Złe hasło!');

  return { id: user.id, username: user.username };
}

module.exports = { register, login };