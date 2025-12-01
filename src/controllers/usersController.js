const { registerRoute } = require('../router');
const { sendJSON, sendError } = require('../responses');
const { schemas } = require('../validators');
const usersService = require('../services/usersService');

async function handleGetMe(req, res) {
  sendJSON(res, 200, { data: { user: req.context.user } });
}

async function handleListUsers(req, res) {
  const users = await usersService.listUsers();
  sendJSON(res, 200, { data: { users } });
}

async function handleGetUserById(req, res) {
  const user = await usersService.findByUuid(req.params.uuid);
  if (!user) {
    sendError(res, 404, 'User not found');
    return;
  }

  sendJSON(res, 200, { data: { user } });
}

async function handleUpdateUser(req, res) {
  if (Object.keys(req.body).length === 0) {
    sendError(res, 400, 'At least one field must be provided for update');
    return;
  }

  const updated = await usersService.updateUser(req.params.uuid, req.body);
  if (!updated) {
    sendError(res, 404, 'User not found');
    return;
  }

  sendJSON(res, 200, { data: { user: updated } });
}

async function handleDeleteUser(req, res) {
  const deleted = await usersService.deleteUser(req.params.uuid);
  if (!deleted) {
    sendError(res, 404, 'User not found');
    return;
  }

  sendJSON(res, 200, { data: { success: true } });
}

function registerUserRoutes() {
  registerRoute({
    method: 'GET',
    path: '/api/users/me',
    auth: true,
    handler: handleGetMe,
  });

  registerRoute({
    method: 'GET',
    path: '/api/users',
    auth: true,
    admin: true,
    handler: handleListUsers,
  });

  registerRoute({
    method: 'GET',
    path: '/api/users/:uuid',
    auth: true,
    admin: true,
    handler: handleGetUserById,
  });

  registerRoute({
    method: 'PUT',
    path: '/api/users/:uuid',
    auth: true,
    admin: true,
    schema: schemas.userUpdate,
    handler: handleUpdateUser,
  });

  registerRoute({
    method: 'DELETE',
    path: '/api/users/:uuid',
    auth: true,
    admin: true,
    handler: handleDeleteUser,
  });
}

module.exports = registerUserRoutes;
