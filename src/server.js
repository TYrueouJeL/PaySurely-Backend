// javascript
const http = require('http');
const { handle } = require('./router');
const { tryHandleSwagger } = require('./swagger');
const config = require('./config');
const createCors = require('./cors');
const registerAuthRoutes = require('./controllers/authController');
const registerUserRoutes = require('./controllers/usersController');
const registerCardRoutes = require('./controllers/cardsController');
const registerTransactionRoutes = require('./controllers/transactionsController');

registerAuthRoutes();
registerUserRoutes();
registerCardRoutes();
registerTransactionRoutes();

const cors = createCors({
    allowedOrigins: config.CORS_ORIGINS
        ? config.CORS_ORIGINS.split(',')
        : (process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',') : undefined),
    allowCredentials: true
});

const server = http.createServer(async (req, res) => {
    await new Promise((resolve) => {
        cors(req, res, resolve);
        if (res.writableEnded || res.finished) resolve();
    });

    if (tryHandleSwagger(req, res)) {
        return;
    }

    await handle(req, res);
});

server.listen(config.port, () => {
    console.log('🚀 Server listening on port http://localhost:%d', config.port);
    console.log('📚 Swagger UI available at http://localhost:%d/docs', config.port);
});
