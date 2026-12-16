*This project has been created as part of the 42 curriculum by megul, mtaheri, rakman, esir.*

# ft_transcendence

## Description

To be filled once the final product scope and game name are finalized in [#23](https://github.com/0xmthan/ft_transcendence/issues/23) (project goal, overview, and key features).

## Instructions

### Prerequisites

Docker and Docker Compose (or Node.js 26 and pnpm for local development).

When Docker is started for the first time, a self-signed certificate is generated for nginx. Browsers may display a warning when accessing the service via a self-signed certificate; you can safely ignore this warning.

There are two example environment files:

- `.env.example` — default configuration. nginx is published on ports 80 and 443, and the app is available at `https://localhost`.
- `.env.rootless.example` — same configuration for Docker running without root privileges, where ports 80 and 443 cannot be bound. It sets `HTTP_PORT=8080` and `HTTPS_PORT=8443` (both must be above `net.ipv4.ip_unprivileged_port_start`), and the app is available at `https://localhost:8443`.

In both files, `HTTP_PORT` and `HTTPS_PORT` control the host ports published by nginx; `docker compose` falls back to 80 and 443 when they are unset. If you change `HTTPS_PORT`, include it in the URL.

### Run

Default (root or privileged Docker):

```sh
cp .env.example .env
docker compose up --build
```

Then open `https://localhost`.

Rootless Docker:

```sh
cp .env.rootless.example .env
docker compose up --build
```

Then open `https://localhost:8443`.

Database data is kept in a Docker volume. `docker compose down` stops everything; `docker compose down -v` also deletes the database.

### Development

Needs Node.js 26 and pnpm.

```sh
cp .env.example .env
pnpm install
pnpm db:up   # dev database only
pnpm dev     # client on http://localhost:5173, server on :3000
```

## Team Information

There are four of us, so everyone is a Developer and three members also hold one extra role, as the subject allows for a 4-person team. The full scope of each role and how it maps to our workflow is in [#20](https://github.com/0xmthan/ft_transcendence/issues/20).

| Login | GitHub | Role(s) | Responsibilities |
| --- | --- | --- | --- |
| `rakman` | [@makrofaj67](https://github.com/makrofaj67) | Product Owner, Developer | Sets the product vision and scope, keeps the backlog ordered and decides feature priorities. Checks each finished issue against its definition of done before closing it, and tracks the subject and evaluation requirements. |
| `mtaheri` | [@0xmthan](https://github.com/0xmthan) | Technical Lead / Architect, Developer | Defines the architecture (monorepo layout, services, data flow) and makes stack and library decisions. Keeps code quality standards (lint, types) and reviews critical pull requests. |
| `esir` | [@Efeyamann](https://github.com/Efeyamann) | Project Manager / Scrum Master, Developer | Organizes meetings and planning, and keeps the team channel active. Follows the board, progress and deadlines, and raises blockers and delay risks early. |
| `megul` | [@MehmetEminGUL](https://github.com/MehmetEminGUL) | Developer | Implements assigned features and modules, and tests and documents them. Reviews other members' pull requests. |

As Developers, all four members write code for the issues they take, review each other's pull requests, test what they build and document their work.

## Project Management

- **Communication:** a team WhatsApp group for day-to-day questions and quick decisions.
- **Meetings:** twice a week, Monday and Thursday, 16:00–17:00 (Istanbul time). We go over what was done since the last meeting, blockers, and who takes which issue next.
- **Meeting notes:** every meeting gets a note in [`docs/meetings/`](docs/meetings/), written from [`TEMPLATE.md`](docs/meetings/TEMPLATE.md).
- **Task tracking:** GitHub Issues on a GitHub Project board with the columns Backlog → To do → In progress → In review → Done.
  - Each member assigns an issue to themselves and moves its card to In progress when they start.
  - Opening a pull request moves the card to In review.
  - The Product Owner checks the issue's definition of done and closes it, which moves the card to Done.
- **Code review:** `main` is protected; every change comes through a pull request approved by at least one other member (see [`CONTRIBUTING.md`](CONTRIBUTING.md)).

## Technical Stack

Everything is written in TypeScript.. The Architect made the final stack decisions in [#7](https://github.com/0xmthan/ft_transcendence/issues/7).

### Frontend

- **React 19:** a component model which fits the menus, profile and chat screens around the game.
- **Vite:** fast dev server with hot reload, and it builds TypeScript and React without extra configuration.
- **Phaser 4:** a 2D game framework that gives us the render loop, sprites, input and camera, so we write game logic instead of canvas plumbing.
- **Tailwind CSS:** utility classes keep styling next to the markup and the UI consistent without writing separate CSS files.
- **TanStack Query:** caches server data and handles loading and error states for API calls.
- **ky:** a small `fetch` wrapper with JSON handling, timeouts and clear HTTP errors.

### Backend

- **Node.js 26:** same language as the frontend, and it runs TypeScript files directly, so the server needs no build step in development.
- **Express 5:** a minimal, well-documented framework; we add only the middleware we need, and v5 handles errors thrown in async routes.
- **Socket.io (planned):** real-time game state and chat over WebSockets, with reconnection and rooms built in.
- **jose:** signs and verifies the JWT stored in an `httpOnly` session cookie, out of reach of page scripts.
- **Zod:** request schemas in the shared package, so the client and server validate input with the same rules and share the types.

### Database

- **PostgreSQL 18:** a reliable relational database; users, friends, matches and achievements are related data that fit tables and foreign keys.
- **Drizzle ORM:** the schema is written in TypeScript and queries are typed.

### Infrastructure and tooling

- **Docker Compose:** starts the database, server, client and nginx with one command, as the subject requires.
- **nginx:** the single entry point: it sends `/api` to the server and everything else to the client, and it will terminate HTTPS.
- **pnpm workspaces:** one repository for `client`, `server` and `shared`, with fast installs and a strict dependency tree.
- **ESLint and Prettier:** catch mistakes and keep one code style across the team.

## Database Schema

To be filled with the table diagram, relations, and key fields as the schema grows (initial `users` table from [#11](https://github.com/0xmthan/ft_transcendence/issues/11)).

## Features List

To be filled with implemented features, short descriptions, and who worked on each as MVP and module issues are completed ([#23](https://github.com/0xmthan/ft_transcendence/issues/23)).

## Modules

To be filled with the chosen Major/Minor modules, point breakdown, justifications, implementation notes, and owners from [#23](https://github.com/0xmthan/ft_transcendence/issues/23).

## Individual Contributions

To be filled by each team member with their concrete features, modules, and challenges solved before evaluation.

## Resources

- [Expressjs docs](https://expressjs.com/en/5x/starter/installing/)
- [Pnpm workspaces docs](https://pnpm.io/workspaces)
- [Eslint docs](https://eslint.org/docs/latest/use/getting-started)
- [Eslint conf docs](https://eslint.org/docs/latest/use/getting-started#configuration)
- [Vite docs](https://vite.dev/guide/)
- [ky readme](https://github.com/sindresorhus/ky/blob/main/readme.md)
- [Drizzle ORM docs](https://orm.drizzle.team/docs/get-started/postgresql-new)
- [Tailwindcss using-vite](https://tailwindcss.com/docs/installation/using-vite)

### AI Usage

To be filled with a transparent summary of how AI tools were used across tasks and parts of the project before evaluation.
