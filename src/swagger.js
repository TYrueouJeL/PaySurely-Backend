const fs = require('fs');
const path = require('path');
const swaggerUiDist = require('swagger-ui-dist');
const { sendJSON } = require('./responses');

const swaggerDocumentPath = path.resolve(__dirname, '..', 'swagger', 'openapi.json');
const swaggerDocument = JSON.parse(fs.readFileSync(swaggerDocumentPath, 'utf-8'));
const swaggerDistPath = swaggerUiDist.absolutePath();

const SWAGGER_HTML = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Custom Node API Docs</title>
    <link rel="stylesheet" href="/docs/swagger-ui.css" />
    <style>
      body { margin: 0; background: #f5f5f5; }
      #swagger-ui { margin: 0 auto; }
    </style>
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="/docs/swagger-ui-bundle.js" crossorigin></script>
    <script src="/docs/swagger-ui-standalone-preset.js" crossorigin></script>
    <script>
      window.addEventListener('load', () => {
        window.ui = SwaggerUIBundle({
          url: '/docs/openapi.json',
          dom_id: '#swagger-ui',
          presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
          layout: 'BaseLayout',
        });
      });
    </script>
  </body>
</html>`;

function normalizePath(pathname) {
  return pathname.replace(/\\+/g, '/');
}

function tryHandleSwagger(req, res) {
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = normalizePath(parsedUrl.pathname);

  if (pathname === '/docs' || pathname === '/docs/' || pathname === '/docs/index.html') {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(SWAGGER_HTML);
    return true;
  }

  if (pathname === '/docs/openapi.json') {
    sendJSON(res, 200, swaggerDocument);
    return true;
  }

  if (pathname.startsWith('/docs/')) {
    const assetName = pathname.replace('/docs/', '');
    if (!assetName) {
      return false;
    }

    const assetPath = path.join(swaggerDistPath, assetName);
    if (!assetPath.startsWith(swaggerDistPath) || !fs.existsSync(assetPath)) {
      return false;
    }

    const ext = path.extname(assetName).toLowerCase();
    const contentType = {
      '.js': 'application/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.png': 'image/png',
      '.svg': 'image/svg+xml',
      '.ico': 'image/x-icon',
      '.json': 'application/json; charset=utf-8',
    }[ext] || 'application/octet-stream';

    res.statusCode = 200;
    res.setHeader('Content-Type', contentType);
    fs.createReadStream(assetPath).pipe(res);
    return true;
  }

  return false;
}

module.exports = {
  tryHandleSwagger,
};
