function setJsonHeaders(res, statusCode = 200) {
  if (!res.headersSent) {
    res.statusCode = statusCode;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Powered-By', 'custom-node-api');
  }
}

function sendJSON(res, statusCode, payload) {
  setJsonHeaders(res, statusCode);
  res.end(JSON.stringify(payload));
}

function sendError(res, statusCode, message, details) {
  const body = { error: { message } };
  if (details) {
    body.error.details = details;
  }
  sendJSON(res, statusCode, body);
}

module.exports = {
  sendJSON,
  sendError,
};
