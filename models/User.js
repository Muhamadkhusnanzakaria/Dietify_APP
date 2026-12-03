const db = require('../config/db');

async function createUser(name, email, passwordHash) {
  await db.execute("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)", [
    name, email, passwordHash,
  ]);
}

async function findUserByEmail(email) {
  const [rows] = await db.execute("SELECT * FROM users WHERE email = ?", [email]);
  if (rows.length === 0) return null;

  const user = rows[0];
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    passwordHash: user.password_hash, 
  };
}

module.exports = { createUser, findUserByEmail };