*This project has been created as part of the 42 curriculum by megul, mtaheri, rakman, esir.*

# ft_transcendence

Bu repo o repo
❤️

## Instructions

### Prerequisites

### Run

```sh
cp .env.example .env
docker compose up --build
```

Then open http://localhost:8080. Settings (database credentials, port) are in `.env`; each variable is described in `.env.example`.

Database data is kept in a Docker volume. `docker compose down` stops everything; `docker compose down -v` also deletes the database.

### Development

Needs Node.js 26 and pnpm.

```sh
cp .env.example .env
pnpm install
pnpm db:up   # dev database only
pnpm dev     # client on http://localhost:5173, server on :3000
```

## Resources

- [Expressjs docs](https://expressjs.com/en/5x/starter/installing/)
- [Pnpm workspaces docs](https://pnpm.io/workspaces)
- [Eslint docs](https://eslint.org/docs/latest/use/getting-started)
- [Eslint conf docs](https://eslint.org/docs/latest/use/getting-started#configuration)
- [Vite docs](https://vite.dev/guide/)
- [ky readme](https://github.com/sindresorhus/ky/blob/main/readme.md)
- [Drizzle ORM docs](https://orm.drizzle.team/docs/get-started/postgresql-new)
