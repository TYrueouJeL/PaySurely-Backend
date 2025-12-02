module.exports = function createCors(options = {}) {
    const {
        allowedOrigins = (process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',') : ['*']),
        allowCredentials = false,
        allowedMethods = 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
        allowedHeaders = 'Content-Type,Authorization'
    } = options;

    return (req, res, next) => {
        const origin = req.headers.origin;
        let allowOrigin = '*';

        if (allowedOrigins.length && !(allowedOrigins.length === 1 && allowedOrigins[0] === '*')) {
            if (origin && allowedOrigins.includes(origin)) allowOrigin = origin;
            else allowOrigin = 'null';
        }

        res.setHeader('Access-Control-Allow-Origin', allowOrigin);
        res.setHeader('Access-Control-Allow-Methods', allowedMethods);
        res.setHeader('Access-Control-Allow-Headers', allowedHeaders);
        if (allowCredentials) res.setHeader('Access-Control-Allow-Credentials', 'true');

        // Prévol CORS
        if (req.method === 'OPTIONS') {
            res.writeHead(204);
            res.end();
            return;
        }

        if (typeof next === 'function') return next();
    };
};
