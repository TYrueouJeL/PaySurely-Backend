const { v4: uuidv4 } = require('uuid');
const db = require('../db');

async function createCardForUser(userId, { numberCard, firstNumbers, lastNumbers, expirationDate }) {
  const uuid = uuidv4();
  await db.query(
    'INSERT INTO card (uuid, numberCard, firstNumbers, lastNumbers, expirationDate, userId) VALUES (?, ?, ?, ?, ?, ?)',
    [uuid, numberCard, firstNumbers, lastNumbers, expirationDate, userId]
  );

  return {
    uuid,
    numberCard,
    firstNumbers,
    lastNumbers,
    expirationDate,
    userId,
  };
}

async function listCardsByUser(userId) {
  return db.query(
    'SELECT uuid, numberCard, firstNumbers, lastNumbers, expirationDate, userId FROM card WHERE userId = ? ORDER BY expirationDate ASC',
    [userId]
  );
}

async function findCardByUuid(uuid) {
  const rows = await db.query(
    'SELECT uuid, numberCard, firstNumbers, lastNumbers, expirationDate, userId FROM card WHERE uuid = ? LIMIT 1',
    [uuid]
  );
  return rows[0] || null;
}

async function updateCard(uuid, updates) {
  const fields = [];
  const values = [];

  if (updates.numberCard !== undefined) {
    fields.push('numberCard = ?');
    values.push(updates.numberCard);
  }
  if (updates.firstNumbers !== undefined) {
    fields.push('firstNumbers = ?');
    values.push(updates.firstNumbers);
  }
  if (updates.lastNumbers !== undefined) {
    fields.push('lastNumbers = ?');
    values.push(updates.lastNumbers);
  }
  if (updates.expirationDate !== undefined) {
    fields.push('expirationDate = ?');
    values.push(updates.expirationDate);
  }
  if (updates.userId !== undefined) {
    fields.push('userId = ?');
    values.push(updates.userId);
  }

  if (fields.length === 0) {
    return findCardByUuid(uuid);
  }

  const result = await db.query(`UPDATE card SET ${fields.join(', ')} WHERE uuid = ?`, [
    ...values,
    uuid,
  ]);

  if (result.affectedRows === 0) {
    return null;
  }

  return findCardByUuid(uuid);
}

async function deleteCard(uuid) {
  const result = await db.query('DELETE FROM card WHERE uuid = ?', [uuid]);
  return result.affectedRows > 0;
}

module.exports = {
  createCardForUser,
  listCardsByUser,
  findCardByUuid,
  updateCard,
  deleteCard,
};
