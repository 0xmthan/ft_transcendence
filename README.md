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

## Project Management

- **Communication:** a team WhatsApp group for day-to-day questions and quick decisions.
- **Meetings:** twice a week, Monday and Thursday, 16:00–17:00 (Istanbul time). We go over what was done since the last meeting, blockers, and who takes which issue next.
- **Meeting notes:** every meeting gets a note in [`docs/meetings/`](docs/meetings/), written from [`TEMPLATE.md`](docs/meetings/TEMPLATE.md).
- **Task tracking:** GitHub Issues on a GitHub Project board with the columns Backlog → To do → In progress → In review → Done.
  - Each member assigns an issue to themselves and moves its card to In progress when they start.
  - Opening a pull request moves the card to In review.
  - The Product Owner checks the issue's definition of done and closes it, which moves the card to Done.
- **Code review:** `main` is protected; every change comes through a pull request approved by at least one other member (see [`CONTRIBUTING.md`](CONTRIBUTING.md)).

## Resources

- [Expressjs docs](https://expressjs.com/en/5x/starter/installing/)
- [Pnpm workspaces docs](https://pnpm.io/workspaces)
- [Eslint docs](https://eslint.org/docs/latest/use/getting-started)
- [Eslint conf docs](https://eslint.org/docs/latest/use/getting-started#configuration)
- [Vite docs](https://vite.dev/guide/)
- [ky readme](https://github.com/sindresorhus/ky/blob/main/readme.md)
- [Drizzle ORM docs](https://orm.drizzle.team/docs/get-started/postgresql-new)
- [Tailwindcss using-vite](https://tailwindcss.com/docs/installation/using-vite)
