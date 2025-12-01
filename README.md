# Custom Node.js API (No Frameworks)

Backend HTTP API built from scratch with core Node.js modules. It exposes JWT-secured endpoints for managing users, payment cards, and transactions. The project features:

- Native `http` server (no Express/Koa/Fastify) with custom router & middleware pipeline
- MySQL persistence via `mysql2/promise`
- Secure password storage with bcrypt
- JWT-based authentication & role-aware authorization
- Centralized validation layer with reusable schema helpers
- Auto-generated OpenAPI (Swagger) documentation served via Swagger UI
- Strict error handling and JSON-only communication

## Directory Layout

```
├── scripts/
│   └── init-db.js        # Database bootstrap script provided by the user
├── src/
│   ├── config.js         # Environment loading & shared settings
│   ├── db.js             # MySQL connection helper
│   ├── server.js         # HTTP server bootstrap (entry point)
│   ├── router.js         # Request router + middleware composition
│   ├── responses.js      # Response helpers (JSON, errors)
│   ├── auth.js           # JWT utilities & auth guard
│   ├── validators.js     # Validation utilities & schemas per resource
│   ├── swagger.js        # Swagger specification + UI handler
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── usersController.js
│   │   ├── cardsController.js
│   │   └── transactionsController.js
│   └── services/
│       ├── usersService.js
│       ├── cardsService.js
│       └── transactionsService.js
├── swagger/
│   └── openapi.json      # Generated spec used by Swagger UI
├── .env.example
├── package.json
└── README.md
```

## API Surface (Summary)

| Method & Path                    | Description                             | Auth |
|----------------------------------|-----------------------------------------|------|
| `POST /api/auth/register`        | Create a new user                       | ❌   |
| `POST /api/auth/login`           | Obtain JWT token                        | ❌   |
| `GET /api/users/me`              | Current user profile                    | ✅   |
| `GET /api/users`                 | List all users (admin only)             | ✅   |
| `POST /api/cards`                | Create card for current user            | ✅   |
| `GET /api/cards`                 | List current user's cards               | ✅   |
| `POST /api/transactions`         | Record a transaction for a card         | ✅   |
| `GET /api/transactions`          | List transactions (own, admin sees all) | ✅   |
| `GET /docs`                      | Swagger UI                              | ❌   |
| `GET /docs/openapi.json`         | Raw OpenAPI spec                        | ❌   |

Additional endpoints (refund toggle, card/transaction lookup) can be added following the same patterns.

## Validation Strategy

1. **Schema descriptors**: each payload schema declares required fields, type checks, regex constraints, min/max ranges, and custom validators.
2. **Central validator**: iterates over schema definition, collects errors, rejects requests with `422` JSON payload.
3. **Guards**: authentication guard validates JWT, loads user, injects into request context; admin guard ensures `role === 'admin'`.

## Swagger Documentation

- Written once in `/swagger/openapi.json`
- Served with Swagger UI assets from `swagger-ui-dist`
- Up-to-date schemas for request/response bodies and error envelopes

## Environment Variables

Copy `.env.example` to `.env` and adjust:

- `PORT`: default `4000`
- `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `JWT_SECRET`, `JWT_EXPIRES_IN`
- `PASSWORD_SALT_ROUNDS`

## Scripts

- `npm run db:init` — executes the provided database bootstrap script
- `npm run dev` — starts server with `nodemon`
- `npm start` — starts server with Node

## Next Steps

1. Install dependencies: `npm install`
2. Configure `.env`
3. Initialize the database: `npm run db:init`
4. Start API server: `npm start`
5. Visit `http://localhost:4000/docs` for interactive documentation
