*This project has been created as part of the 42 curriculum by megul, mtaheri, rakman, esir.*

# ft_transcendence

## Description

**Will Freeze Together** is a 2D multiplayer web game. The full overview and key features will be added once the product scope is finalized in [#23](https://github.com/0xmthan/ft_transcendence/issues/23).

## Instructions

### Prerequisites

Docker and Docker Compose (or Node.js 26 and pnpm for local development).

When Docker is started for the first time, a self-signed certificate is generated for nginx. Browsers may display a warning when accessing the service via a self-signed certificate; you can safely ignore this warning.

Copy `.env.example` to `.env`. By default nginx is published on ports 80 and 443, and the app is available at `https://localhost`.

`HTTP_PORT` and `HTTPS_PORT` control the host ports published by nginx; `docker compose` falls back to 80 and 443 when they are unset. If you run Docker without root privileges and cannot bind 80/443, uncomment and set them in `.env` (e.g. `HTTP_PORT=8080` and `HTTPS_PORT=8443`, both above `net.ipv4.ip_unprivileged_port_start`). If you change `HTTPS_PORT`, include it in the URL.

### Run

```sh
cp .env.example .env
docker compose up --build
```

Then open `https://localhost` (or `https://localhost:<HTTPS_PORT>` if you changed the port).

Database data is kept in a Docker volume. `docker compose down` stops everything; `docker compose down -v` also deletes the database.

### Development

Needs Node.js 26 and pnpm.

```sh
cp .env.example .env
pnpm install
pnpm db:up   # dev database only
pnpm dev     # client on http://localhost:5173, server on :3000
```

To test art and mechanics without a server, database or login, run only the client and pick **Debug world** in the main menu. It is not part of production builds.

```sh
pnpm --filter @ft/client dev
```

### GitHub OAuth Setup

GitHub sign-in is optional; if its credentials are left empty, the server starts normally and standard email/password authentication keeps working.

1. Open GitHub **Settings → Developer settings → OAuth Apps → New OAuth App**.
2. Set the **Homepage URL** and **Authorization callback URL** to match your environment:
   - Local development (`pnpm dev`): `http://localhost:5173/api/auth/github/callback`
   - Docker / HTTPS default: `https://localhost/api/auth/github/callback` (or `https://localhost:<HTTPS_PORT>/api/auth/github/callback` when using a custom `HTTPS_PORT`)
3. Copy the generated Client ID and Client Secret into your local `.env` (never commit `.env`; keep `.env.example` empty):

```env
GITHUB_CLIENT_ID=your-github-oauth-client-id
GITHUB_CLIENT_SECRET=your-github-oauth-client-secret
GITHUB_CALLBACK_URL=https://localhost/api/auth/github/callback
```

If `GITHUB_CALLBACK_URL` is omitted, the server derives `<protocol>://<host>/api/auth/github/callback` from the incoming request headers behind nginx.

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

PostgreSQL, defined in [`apps/server/src/db/schema.ts`](apps/server/src/db/schema.ts) with Drizzle; migrations are in [`apps/server/drizzle`](apps/server/drizzle) and run when the server starts. Schema v2 comes from [#37](https://github.com/0xmthan/ft_transcendence/issues/37).

<!-- db-diagram:start (generated by `pnpm db:diagram`, do not edit by hand) -->

```mermaid
---
config:
  layout: elk
---
%%{init: {"er": {"layoutDirection": "LR"}}}%%
erDiagram
    users ||--o{ user_recovery_codes : "user_id"
    users ||--o| api_keys : "user_id"
    users ||--o{ friendships : "requester_id"
    users ||--o{ friendships : "addressee_id"
    matches ||--o{ match_players : "match_id"
    users |o--o{ match_players : "user_id"
    users ||--o| user_stats : "user_id"
    users ||--o{ user_badges : "user_id"
    matches |o--o{ user_badges : "match_id"

    users {
        integer id PK
        text email UK
        text username
        text password_hash "null for OAuth-only accounts"
        text github_id UK "null if not linked with GitHub"
        text totp_secret "encrypted TOTP secret, null when 2FA is not set up"
        boolean totp_enabled "true only after first valid code check"
        integer totp_last_step "last accepted 30s TOTP step"
        text avatar_path "null = default avatar"
        text character_hash "null = default character"
        timestamptz created_at
        timestamptz updated_at
    }
    user_recovery_codes {
        integer id PK
        integer user_id FK
        text code_hash "HMAC-SHA256 hash of a one-time recovery code"
        timestamptz used_at "set when the code is consumed"
        timestamptz created_at
    }
    api_keys {
        integer user_id PK, FK
        text key_hash UK "SHA-256 of the key, the key itself is never stored"
        timestamptz created_at
    }
    friendships {
        integer id PK
        integer requester_id FK
        integer addressee_id FK
        friendship_status status "pending | accepted"
        timestamptz created_at
        timestamptz accepted_at "set when accepted"
    }
    matches {
        integer id PK
        uuid game_id UK "given by the game server when the match starts"
        match_mode mode "coop | duel"
        timestamptz started_at
        timestamptz ended_at
        integer duration_seconds
    }
    match_players {
        integer id PK
        integer match_id FK
        integer user_id FK "null if the account was deleted"
        match_result result "win | loss | draw"
        boolean left_early "left before the end: a loss and no XP"
        integer xp_earned
        integer enemies_killed
        integer spirit_shards
        integer wood_burned
        integer rescues
        integer snowball_hits
    }
    user_stats {
        integer user_id PK, FK
        integer xp "level = floor(xp / 200)"
        integer matches_played
        integer wins
        integer enemies_killed
        integer spirit_shards
        integer wood_burned
        integer rescues
        integer snowball_hits
        timestamptz updated_at
    }
    user_badges {
        integer user_id PK, FK
        badge badge PK "keeper_of_the_flame | wood_hoarder | frost_hunter | rescuer | snowball_sharpshooter"
        timestamptz unlocked_at
        integer match_id FK "match that unlocked it, null if deleted"
    }
```

<!-- db-diagram:end -->

| Table                 | What it stores                                                                                                                                                                                    |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`               | Account, profile, optional `github_id` for OAuth 2.0 accounts (nullable `password_hash`), and 2FA fields (`totp_secret`, `totp_enabled`, `totp_last_step`). `avatar_path` `null` = default avatar. |
| `user_recovery_codes` | One-time 2FA backup codes stored as keyed HMAC-SHA256 hashes; `used_at` is set atomically when consumed.                                                                                          |
| `friendships`         | One row per pair of users. `pending` until the addressee accepts; a declined or cancelled request is deleted, so they can ask again later.                                                        |
| `matches`             | One finished match: mode, start, end and length. `game_id` is the id the game server gave the match, so the same match can't be saved twice.                                                      |
| `match_players`       | One row per player in a match: their result and what they did in it. Players who leave early get `left_early` and a loss.                                                                         |
| `user_stats`          | Lifetime totals and XP (level = `floor(xp / 200)`). Created on the user's first finished match; no row means nothing played yet.                                                                  |
| `user_badges`         | Unlocked badges: `keeper_of_the_flame`, `wood_hoarder`, `frost_hunter`, `rescuer`, `snowball_sharpshooter`. Names, rules and icons live in code.                                                  |

**Rules the database enforces**

- Every user has at least one sign-in method (`password_hash IS NOT NULL OR github_id IS NOT NULL`), and 2FA cannot be enabled without an encrypted secret (`NOT totp_enabled OR totp_secret IS NOT NULL`).
- No friending yourself (`requester_id <> addressee_id`), and one row per pair in either direction: a unique index on `(least(a, b), greatest(a, b))` also stops two people sending each other a request at the same time.
- `accepted_at` is set exactly when `status` is `accepted`.
- A user is in a match at most once (`match_id`, `user_id` unique), and the same badge can't be unlocked twice (primary key `user_id`, `badge`).
- Counts and XP can't be negative, wins can't exceed matches played, a match can't end before it starts, and a player who left early has `xp_earned = 0`.

**Deleting a user** removes their recovery codes, friendships, stats and badges (`ON DELETE CASCADE`). Their `match_players` rows stay with `user_id` set to `null`, so the other players keep the match in their history. Deleting a match removes its `match_players` rows and keeps any badges unlocked in it (`match_id` set to `null`).

**Indexes** besides primary and unique keys: `user_recovery_codes(user_id)` for backup code lookup, `friendships(requester_id)` and `friendships(addressee_id)` for the friend list and requests, `match_players(user_id)` for match history, `matches(ended_at)`, and `user_stats(xp DESC, user_id)` and `user_stats(wins DESC, user_id)` for the leaderboards, where `user_id` keeps tied ranks in a fixed order.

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
- [The Book of Shaders](https://thebookofshaders.com/)
  - [Uniforms](https://thebookofshaders.com/03/)
  - [Shaping functions](https://thebookofshaders.com/05/)
  - [Random](https://thebookofshaders.com/10/)
  - [Noise](https://thebookofshaders.com/11/)

### AI Usage

- **Game assets:** all the game assets except the sounds were generated with Claude by `mtaheri`.
- **Sound effects:** the files in [`apps/client/src/game/assets/sounds`](apps/client/src/game/assets/sounds) were generated with ElevenLabs Sound Effects v3 by `esir`, then trimmed and levelled with ffmpeg. They are used under the [ElevenLabs terms](https://elevenlabs.io/sound-effects-terms): they are part of this game and may not be reused or shared on their own.

To be filled with a transparent summary of how AI tools were used across tasks and parts of the project before evaluation.
