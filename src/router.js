const { sendError } = require('./responses');
const { validateSchema } = require('./validators');
const { authenticateRequest, ensureAdmin } = require('./auth');

const routes = [];
const METHODS_WITH_BODY = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function normalizePath(pathname) {
  if (!pathname || pathname === '/') {
    return '/';
  }
  const cleaned = pathname.replace(/\/+/g, '/').replace(/\/$/, '');
  return cleaned || '/';
}

function toSegments(pathname) {
  const normalized = normalizePath(pathname);
  if (normalized === '/') {
    return [];
  }
  return normalized
    .split('/')
    .filter(Boolean)
    .map((segment) => segment.trim());
}

function registerRoute({ method, path, handler, schema = null, auth = false, admin = false }) {
  routes.push({
    method: method.toUpperCase(),
    path: normalizePath(path),
    pathSegments: toSegments(path),
    handler,
    schema,
    auth,
    admin,
  });
}

function matchRoute(method, pathname) {
  const targetSegments = toSegments(pathname);

  for (const route of routes) {
    if (route.method !== method) {
      // eslint-disable-next-line no-continue
      continue;
    }

    if (route.pathSegments.length !== targetSegments.length) {
      // eslint-disable-next-line no-continue
      continue;
    }

    const params = {};
    let matched = true;

    for (let i = 0; i < route.pathSegments.length; i += 1) {
      const routeSegment = route.pathSegments[i];
      const targetSegment = targetSegments[i];

      if (routeSegment.startsWith(':')) {
        const paramName = routeSegment.slice(1);
        params[paramName] = targetSegment;
        continue; // eslint-disable-line no-continue
      }

      if (routeSegment !== targetSegment) {
        matched = false;
        break;
      }
    }

    if (matched) {
      return { route, params };
    }
  }

  return null;
}

function parseJSONBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) {
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        req.connection.destroy();
      }
    });

    req.on('end', () => {
      if (!raw) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          resolve(parsed);
        } else {
          reject(Object.assign(new Error('Body must be a JSON object'), { statusCode: 400 }));
        }
      } catch (err) {
        reject(Object.assign(new Error('Invalid JSON payload'), { statusCode: 400 }));
      }
    });

    req.on('error', reject);
  });
}

async function handle(req, res) {
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = normalizePath(parsedUrl.pathname);
  const method = req.method.toUpperCase();

  const matched = matchRoute(method, pathname);
  if (!matched) {
    sendError(res, 404, 'Route not found');
    return;
  }

  const { route, params } = matched;

  req.context = {
    query: Object.fromEntries(parsedUrl.searchParams.entries()),
    params,
  };
  req.params = params;
  req.body = {};

  if (METHODS_WITH_BODY.has(method)) {
    try {
      req.body = await parseJSONBody(req);
    } catch (err) {
      sendError(res, err.statusCode || 400, err.message || 'Invalid payload');
      return;
    }
  }

  if (route.schema) {
    const validationErrors = validateSchema(req.body, route.schema);
    if (validationErrors.length > 0) {
      sendError(res, 422, 'Validation failed', validationErrors);
      return;
    }
  }

  try {
    if (route.auth) {
      await authenticateRequest(req);
    }
    if (route.admin) {
      ensureAdmin(req.context.user);
    }

    await route.handler(req, res);
  } catch (err) {
    if (res.writableEnded) {
      return;
    }
    const status = err.statusCode || 500;
    const message = err.message || 'Internal server error';
    sendError(res, status, message);
  }
}

module.exports = {
  registerRoute,
  handle,
};
