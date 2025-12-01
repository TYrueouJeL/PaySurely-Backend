const bcrypt = require('bcrypt');
const { registerRoute } = require('../router');
const { schemas } = require('../validators');
const { sendJSON, sendError } = require('../responses');
const usersService = require('../services/usersService');
const { generateToken } = require('../auth');

async function handleRegister(req, res) {
  const existing = await usersService.findByEmail(req.body.email);
  if (existing) {
    sendError(res, 409, 'Email already registered');
    return;
  }

  const user = await usersService.createUser(req.body);
  const token = generateToken(user);

  sendJSON(res, 201, {
    data: {
      user,
      token,
    },
  });
}

async function handleLogin(req, res) {
  const user = await usersService.findByEmail(req.body.email);
  if (!user) {
    sendError(res, 401, 'Invalid credentials');
    return;
  }

  const match = await bcrypt.compare(req.body.password, user.password);
  if (!match) {
    sendError(res, 401, 'Invalid credentials');
    return;
  }

  const safeUser = {
    uuid: user.uuid,
    username: user.username,
    email: user.email,
    role: user.role,
  };

  const token = generateToken(safeUser);

  sendJSON(res, 200, {
    data: {
      user: safeUser,
      token,
    },
  });
}

function registerAuthRoutes() {
  registerRoute({
    method: 'POST',
    path: '/api/auth/register',
    schema: schemas.register,
    handler: handleRegister,
  });

  registerRoute({
    method: 'POST',
    path: '/api/auth/login',
    schema: schemas.login,
    handler: handleLogin,
  });
}

module.exports = registerAuthRoutes;
