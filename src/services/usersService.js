const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcrypt');
const db = require('../db');
const config = require('../config');

async function createUser({ username, email, password }) {
  const hashed = await bcrypt.hash(password, config.passwordSaltRounds);
  const uuid = uuidv4();

  await db.query(
    `INSERT INTO users (uuid, username, email, password) VALUES (?, ?, ?, ?)`,
    [uuid, username, email, hashed]
  );

  return {
    uuid,
    username,
    email,
    role: 'user',
  };
}

async function findByEmail(email) {
  const rows = await db.query(`SELECT * FROM users WHERE email = ? LIMIT 1`, [email]);
  return rows[0] || null;
}

async function findByUuid(uuid) {
  const rows = await db.query(`SELECT * FROM users WHERE uuid = ? LIMIT 1`, [uuid]);
  return rows[0] || null;
}

async function listUsers() {
  return db.query(
    `SELECT uuid, username, email, role, created_at FROM users ORDER BY created_at DESC`
  );
}

async function updateUser(uuid, updates) {
  const fields = [];
  const values = [];

  if (updates.username !== undefined) {
    fields.push('username = ?');
    values.push(updates.username);
  }

  if (updates.email !== undefined) {
    const existing = await db.query(`SELECT uuid FROM users WHERE email = ? AND uuid <> ?`, [
      updates.email,
      uuid,
    ]);
    if (existing.length > 0) {
      const err = new Error('Email already in use');
      err.statusCode = 409;
      throw err;
    }
    fields.push('email = ?');
    values.push(updates.email);
  }

  if (updates.role !== undefined) {
    fields.push('role = ?');
    values.push(updates.role);
  }

  if (fields.length === 0) {
    return findByUuid(uuid);
  }

  const result = await db.query(`UPDATE users SET ${fields.join(', ')} WHERE uuid = ?`, [
    ...values,
    uuid,
  ]);

  if (result.affectedRows === 0) {
    return null;
  }

  return findByUuid(uuid);
}

async function deleteUser(uuid) {
  const result = await db.query(`DELETE FROM users WHERE uuid = ?`, [uuid]);
  return result.affectedRows > 0;
}

module.exports = {
  createUser,
  findByEmail,
  findByUuid,
  listUsers,
  updateUser,
  deleteUser,
};
