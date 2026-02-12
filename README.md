# Cocos Capital Challenge Back-End

### Stack

- **API**: Node.js, Express
- **PKG MANAGER**: pnpm
- **ORM**: TypeORM
- **DB**: PostgreSQL
- **Infra**: Docker + docker-compose

## Requisites

- Node.js >= 18
- **Development / Test:** Docker & Docker Compose (local database).
- **Production:** PostgreSQL database;

## Environment variables

The variables provided in `env.example` can be used as an example for a `.env` file.

## Install Dependencies

```bash
pnpm install
cp .env.example .env
```

## Run with Docker (recommended)

**Requirements:** Docker Desktop installed and running.

**Steps:**

1. Make sure Docker Desktop is running.
2. In the terminal, run:

```bash
docker compose up --build
```

3. Wait until you see the message: `API listening on http://localhost:3000`
4. Test the health check: `http://localhost:3000/api/health`

**To Stop:** Press `Ctrl + C` or run `docker compose down`

## Run with pnpm

**Requirements:** PostgreSQL database running.

**Steps:**

1. Make sure you already installed the packages with:

```bash
pnpm install
```

2. To run API:

```bash
pnpm dev
```

3. Wait until you see the message: `API listening on http://localhost:3000`
4. Test the health check: `http://localhost:3000/api/health`

**To Stop:** Press `Ctrl + C`


## Endpoints

Base URL: `http://localhost:3000/api`

### 1. Portfolio

`GET /api/users/:userid/portfolio`

Returns the total account value, available pesos, and a list of positions (asset, quantity, total value in $, and return %).

### 2. Search Instruments

`GET /api/instruments/search?q={text}` or `GET /api/instruments/search?query={text}`

Returns instruments that match by ticker or name (case-insensitive search).

### 3. Send Order

`POST /api/orders`

Body (JSON):

- `userid` (string, required)
- `instrumentid` (string, required)
- `side` (string, required): `BUY` | `SELL` | `CASH_IN` | `CASH_OUT`
- `type` (string, required): `MARKET` | `LIMIT`
- `quantity` (number, optional): stocks amount
- `amount` (number, optional): amount of pesos (floor(amount/precio))
- `price` (number, required if type is `LIMIT`)

MARKET orders are executed immediately (status `FILLED`). LIMIT orders are saved with status `NEW`.

### 4. Cancel Order

`PATCH /api/orders/:orderId/cancel`

Body (JSON):

- `userid` (string, required)

Orders can only be cancelled in `NEW` status.

## Tests

```bash
pnpm docker:test
```

or

```bash
pnpm test
```

## Postman Collection

- **Postman:** import `postman/cocos-api.postman_collection.json` into postman app.