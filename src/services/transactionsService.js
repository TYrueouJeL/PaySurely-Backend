const { v4: uuidv4 } = require('uuid');
const db = require('../db');

async function createTransaction(userId, { amount, isRefunded = false, message = null, cardId }) {
  const uuid = uuidv4();
  await db.query(
    `INSERT INTO transaction (uuid, amount, isRefunded, message, userId, cardId)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [uuid, amount, isRefunded, message, userId, cardId]
  );

  return {
    uuid,
    amount,
    isRefunded,
    message,
    userId,
    cardId,
  };
}

async function listTransactionsForUser(user) {
  if (user.role === 'admin') {
    return db.query(
      `SELECT t.uuid, t.amount, t.transactionDate, t.isRefunded, t.message, t.userId, t.cardId,
              u.username, c.numberCard
         FROM transaction t
         LEFT JOIN users u ON u.uuid = t.userId
         LEFT JOIN card c ON c.uuid = t.cardId
         ORDER BY t.transactionDate DESC`
    );
  }

  return db.query(
    `SELECT t.uuid, t.amount, t.transactionDate, t.isRefunded, t.message, t.cardId
       FROM transaction t
      WHERE t.userId = ?
      ORDER BY t.transactionDate DESC`,
    [user.uuid]
  );
}

async function findTransactionByUuid(uuid) {
  const rows = await db.query(
    `SELECT uuid, amount, transactionDate, isRefunded, message, userId, cardId
       FROM transaction WHERE uuid = ? LIMIT 1`,
    [uuid]
  );
  return rows[0] || null;
}

async function updateTransaction(uuid, updates) {
  const fields = [];
  const values = [];

  if (updates.amount !== undefined) {
    fields.push('amount = ?');
    values.push(updates.amount);
  }
  if (updates.isRefunded !== undefined) {
    fields.push('isRefunded = ?');
    values.push(updates.isRefunded);
  }
  if (updates.message !== undefined) {
    fields.push('message = ?');
    values.push(updates.message);
  }
  if (updates.cardId !== undefined) {
    fields.push('cardId = ?');
    values.push(updates.cardId);
  }

  if (fields.length === 0) {
    return findTransactionByUuid(uuid);
  }

  const result = await db.query(`UPDATE transaction SET ${fields.join(', ')} WHERE uuid = ?`, [
    ...values,
    uuid,
  ]);

  if (result.affectedRows === 0) {
    return null;
  }

  return findTransactionByUuid(uuid);
}

async function deleteTransaction(uuid) {
  const result = await db.query('DELETE FROM transaction WHERE uuid = ?', [uuid]);
  return result.affectedRows > 0;
}

module.exports = {
  createTransaction,
  listTransactionsForUser,
  findTransactionByUuid,
  updateTransaction,
  deleteTransaction,
};
