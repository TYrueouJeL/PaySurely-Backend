const { registerRoute } = require('../router');
const { sendJSON, sendError } = require('../responses');
const { schemas } = require('../validators');
const transactionsService = require('../services/transactionsService');
const cardsService = require('../services/cardsService');

function ensureTransactionAccess(user, transaction) {
  if (user.role === 'admin') {
    return true;
  }
  return transaction.userId === user.uuid;
}

async function ensureCardAccess(user, cardId) {
  const card = await cardsService.findCardByUuid(cardId);
  if (!card) {
    return null;
  }
  if (user.role !== 'admin' && card.userId !== user.uuid) {
    return null;
  }
  return card;
}

async function handleCreateTransaction(req, res) {
  const card = await ensureCardAccess(req.context.user, req.body.cardId);
  if (!card) {
    sendError(res, 404, 'Card not found for current user');
    return;
  }

  const tx = await transactionsService.createTransaction(card.userId, req.body);
  sendJSON(res, 201, { data: { transaction: tx } });
}

async function handleListTransactions(req, res) {
  const transactions = await transactionsService.listTransactionsForUser(req.context.user);
  sendJSON(res, 200, { data: { transactions } });
}

async function handleGetTransaction(req, res) {
  const tx = await transactionsService.findTransactionByUuid(req.params.uuid);
  if (!tx || !ensureTransactionAccess(req.context.user, tx)) {
    sendError(res, 404, 'Transaction not found');
    return;
  }

  sendJSON(res, 200, { data: { transaction: tx } });
}

async function handleUpdateTransaction(req, res) {
  if (Object.keys(req.body).length === 0) {
    sendError(res, 400, 'At least one field must be provided for update');
    return;
  }

  const existing = await transactionsService.findTransactionByUuid(req.params.uuid);
  if (!existing || !ensureTransactionAccess(req.context.user, existing)) {
    sendError(res, 404, 'Transaction not found');
    return;
  }

  if (req.body.cardId) {
    const card = await ensureCardAccess(req.context.user, req.body.cardId);
    if (!card) {
      sendError(res, 404, 'Target card not accessible');
      return;
    }
  }

  const updated = await transactionsService.updateTransaction(req.params.uuid, req.body);
  sendJSON(res, 200, { data: { transaction: updated } });
}

async function handleDeleteTransaction(req, res) {
  const existing = await transactionsService.findTransactionByUuid(req.params.uuid);
  if (!existing || !ensureTransactionAccess(req.context.user, existing)) {
    sendError(res, 404, 'Transaction not found');
    return;
  }

  await transactionsService.deleteTransaction(req.params.uuid);
  sendJSON(res, 200, { data: { success: true } });
}

function registerTransactionRoutes() {
  registerRoute({
    method: 'POST',
    path: '/api/transactions',
    schema: schemas.transaction,
    auth: true,
    handler: handleCreateTransaction,
  });

  registerRoute({
    method: 'GET',
    path: '/api/transactions',
    auth: true,
    handler: handleListTransactions,
  });

  registerRoute({
    method: 'GET',
    path: '/api/transactions/:uuid',
    auth: true,
    handler: handleGetTransaction,
  });

  registerRoute({
    method: 'PUT',
    path: '/api/transactions/:uuid',
    auth: true,
    schema: schemas.transactionUpdate,
    handler: handleUpdateTransaction,
  });

  registerRoute({
    method: 'DELETE',
    path: '/api/transactions/:uuid',
    auth: true,
    handler: handleDeleteTransaction,
  });
}

module.exports = registerTransactionRoutes;
