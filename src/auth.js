const jwt = require('jsonwebtoken');
const config = require('./config');
const usersService = require('./services/usersService');

function generateToken(user) {
  const payload = {
    sub: user.uuid,
    role: user.role,
  };

  return jwt.sign(payload, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
}

async function authenticateRequest(req) {
  const header = req.headers.authorization || req.headers.Authorization;

  if (!header || !header.startsWith('Bearer ')) {
    const error = new Error('Authorization header missing or malformed');
    error.statusCode = 401;
    throw error;
  }

  const token = header.slice('Bearer '.length).trim();
  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    const user = await usersService.findByUuid(decoded.sub);
    if (!user) {
      const err = new Error('User not found');
      err.statusCode = 401;
      throw err;
    }

    req.context.user = {
      uuid: user.uuid,
      username: user.username,
      email: user.email,
      role: user.role,
      createdAt: user.created_at,
    };

    return req.context.user;
  } catch (err) {
    if (!err.statusCode) {
      err.statusCode = 401;
      err.message = 'Invalid or expired token';
    }
    throw err;
  }
}

function ensureAdmin(user) {
  if (!user || user.role !== 'admin') {
    const err = new Error('Admin privileges required');
    err.statusCode = 403;
    throw err;
  }
}

module.exports = {
  generateToken,
  authenticateRequest,
  ensureAdmin,
};
