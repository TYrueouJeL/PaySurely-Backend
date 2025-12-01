const http = require('http');
const { handle } = require('./router');
const { tryHandleSwagger } = require('./swagger');
const config = require('./config');
const registerAuthRoutes = require('./controllers/authController');
const registerUserRoutes = require('./controllers/usersController');
const registerCardRoutes = require('./controllers/cardsController');
const registerTransactionRoutes = require('./controllers/transactionsController');

registerAuthRoutes();
registerUserRoutes();
registerCardRoutes();
registerTransactionRoutes();

const server = http.createServer(async (req, res) => {
  if (tryHandleSwagger(req, res)) {
    return;
  }

  await handle(req, res);
});

server.listen(config.port, () => {
  console.log('🚀 Server listening on port http://localhost:%d', config.port);
  console.log('📚 Swagger UI available at http://localhost:%d/docs', config.port);
});
