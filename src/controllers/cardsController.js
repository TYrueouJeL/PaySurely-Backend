const { registerRoute } = require('../router');
const { sendJSON, sendError } = require('../responses');
const { schemas } = require('../validators');
const cardsService = require('../services/cardsService');

function ensureOwnershipOrAdmin(user, cardOwnerId) {
  if (user.role === 'admin') {
    return true;
  }
  return cardOwnerId === user.uuid;
}

async function handleCreateCard(req, res) {
  const newCard = await cardsService.createCardForUser(req.context.user.uuid, req.body);
  sendJSON(res, 201, { data: { card: newCard } });
}

async function handleListCards(req, res) {
  if (req.context.user.role === 'admin' && req.context.query.userId) {
    const cards = await cardsService.listCardsByUser(req.context.query.userId);
    sendJSON(res, 200, { data: { cards } });
    return;
  }

  const cards = await cardsService.listCardsByUser(req.context.user.uuid);
  sendJSON(res, 200, { data: { cards } });
}

async function handleGetCard(req, res) {
  const card = await cardsService.findCardByUuid(req.params.uuid);
  if (!card || !ensureOwnershipOrAdmin(req.context.user, card.userId)) {
    sendError(res, 404, 'Card not found');
    return;
  }

  sendJSON(res, 200, { data: { card } });
}

async function handleUpdateCard(req, res) {
  if (Object.keys(req.body).length === 0) {
    sendError(res, 400, 'At least one field must be provided for update');
    return;
  }

  if (req.body.userId && req.context.user.role !== 'admin') {
    sendError(res, 403, 'Only admins can transfer cards between users');
    return;
  }

  const existing = await cardsService.findCardByUuid(req.params.uuid);
  if (!existing || !ensureOwnershipOrAdmin(req.context.user, existing.userId)) {
    sendError(res, 404, 'Card not found');
    return;
  }

  const updated = await cardsService.updateCard(req.params.uuid, req.body);
  sendJSON(res, 200, { data: { card: updated } });
}

async function handleDeleteCard(req, res) {
  const card = await cardsService.findCardByUuid(req.params.uuid);
  if (!card || !ensureOwnershipOrAdmin(req.context.user, card.userId)) {
    sendError(res, 404, 'Card not found');
    return;
  }

  await cardsService.deleteCard(req.params.uuid);
  sendJSON(res, 200, { data: { success: true } });
}

function registerCardRoutes() {
  registerRoute({
    method: 'POST',
    path: '/api/cards',
    schema: schemas.card,
    auth: true,
    handler: handleCreateCard,
  });

  registerRoute({
    method: 'GET',
    path: '/api/cards',
    auth: true,
    handler: handleListCards,
  });

  registerRoute({
    method: 'GET',
    path: '/api/cards/:uuid',
    auth: true,
    handler: handleGetCard,
  });

  registerRoute({
    method: 'PUT',
    path: '/api/cards/:uuid',
    auth: true,
    schema: schemas.cardUpdate,
    handler: handleUpdateCard,
  });

  registerRoute({
    method: 'DELETE',
    path: '/api/cards/:uuid',
    auth: true,
    handler: handleDeleteCard,
  });
}

module.exports = registerCardRoutes;
