# Design system

Our own UI kit for the menus and overlays. No UI library: Tailwind v4 classes on top of the tokens in [`apps/client/src/index.css`](../apps/client/src/index.css), and the components in [`apps/client/src/ui/`](../apps/client/src/ui/).

Rule: colors, font sizes and letter spacing come from the tokens below. Do not write `white`, `black`, `red-400` or arbitrary values like `text-[13px]` in new code.

## Colors

The palette follows the game: dark winter night, campfire warmth, frost.

| Token | Hex | Use |
| --- | --- | --- |
| `night-950` | `#05070a` | menu and panel background |
| `night-900` | `#0d1117` | page background (same as the game canvas) |
| `night-800` | `#161c26` | raised surface (tooltip) |
| `night-700` | `#222b38` | muted fill (away avatar) |
| `night-600` | `#2c3a4d` | grid lines, borders on dark fills |
| `snow` | `#f3f6fa` | text and borders, with opacity |
| `fire-300` | `#ffc46b` | warning text |
| `fire-400` | `#ffa53a` | warning dot |
| `fire-500` | `#ff8c00` | campfire, selected tab, progress |
| `fire-600` | `#e0610a` | pressed / strong fire |
| `frost-200` | `#c4e9fa` | "you" badge text |
| `frost-400` | `#4fc3f7` | local player, focus ring |
| `frost-600` | `#1f8cc4` | strong frost |
| `moss-400` | `#81c784` | other players, success |
| `ember-400` | `#ff7a6b` | errors |

Text on `night-950`: `snow` for main text, `snow/60` for secondary text. Do not go below `snow/50`, which is the lowest that keeps 4.5:1 contrast. `snow/10` to `snow/30` is only for borders.

## Type

Two fonts: `font-display` (Cinzel) for titles, buttons and tabs, always uppercase with wide tracking; `font-sans` (Inter) for everything else.

| Token | Size | Use |
| --- | --- | --- |
| `text-caption` | 12px | labels, badges, footers |
| `text-body` | 14px | normal text, text buttons |
| `text-label` | 16px | menu buttons |
| `text-title` | 24px | modal titles |
| `text-code` | 36px | room code |
| `text-display` | 48px | main title |

Letter spacing: `tracking-menu` (menu buttons), `tracking-label` (text buttons, tabs, headings), `tracking-code` (code input).

## Icons

`<Icon name="copy" />` from [`Icon.tsx`](../apps/client/src/ui/Icon.tsx). Our own set on a 24×24 grid with 2px round strokes, drawn in `currentColor`: `arrowLeft`, `chevronLeft`, `chevronRight`, `turnLeft`, `turnRight`, `close`, `copy`, `check`, `logOut`, `logIn`, `tent`, `shirt`, `bug`, `user`, `users`, `github`, `shield`, `signal`, `alert`, `flame`, `crown`, `plug`, `sun`, `moon`, `volume`, `volumeOff`, `snowflake`. Icons are hidden from screen readers unless you pass `label`, which you need when the icon is the only content of a control.

To add one, draw it on a 24×24 grid and add its path to `PATHS`.

## Components

| Component | Where it is used | Notes |
| --- | --- | --- |
| `Button` | every menu | `variant="menu"` big entry, `variant="text"` small action, `variant="provider"` third-party sign-in; `hint` shows a key, `icon` adds an icon |
| `Kbd` | inside `Button` | hidden on touch screens |
| `Input` | login, sign up, join game | label and error are wired with `aria-describedby`; `error={true}` marks it invalid when the caller shows the message |
| `Tabs` | log in / sign up | arrow keys, Home and End move between tabs; the caller renders the `role="tabpanel"` with `tabId()` |
| `Modal` | privacy policy, terms | focus moves in, Esc and clicking outside close it |
| `Card` | modal, room player list, toasts, HUD | the dark panel surface |
| `Badge` | ping, "you", "disconnected" | `tone`: neutral, frost, success, warning, danger; the text carries the meaning, the dot only repeats it |
| `Avatar` | player list, account, profile | the user's picture, or the first letter; `self` / `other` match the player colors in the game |
| `Toast` | room notices | put the list in a `role="status"` region |
| `ProgressBar` | reconnect countdown, feeding the fire, fire fuel | `value` from 0 to 1, `role="progressbar"` |
| `Tooltip` | copy room code | shows on hover and focus, Esc hides it; children get the id for `aria-describedby` |
| `CustomisePanel` | character screen | one row for each choice: arrows step through it, colours below |
| `LanguageSelect` | every menu, top right | changes the language without a reload |
| `Icon` | buttons, toasts, title | see above |

## Text and languages

The app is in English, Turkish, French and German. No text is written directly in a component: add a key to [`i18n/en.ts`](../apps/client/src/i18n/en.ts) and to `tr.ts`, `fr.ts` and `de.ts`, then show it with `t('my.key', { name })`. The build fails when a language misses a key. It also works in the game scene.

- Keep the key in state and memo, not the text, so it changes with the language.
- New validation rules in `packages/shared` give a `ValidationCode`, not a sentence.
- Names of new character pieces go to `i18n/characters.ts`, the legal pages are in `legal/content/`.
- German is the longest: check that it fits.

## Accessibility checklist

- Every control works with the keyboard and shows a focus style (`focus-visible`).
- Text contrast is at least 4.5:1 (see colors).
- Color is never the only signal: badges and errors always have text.
- Icon-only controls need `label` on the icon.
