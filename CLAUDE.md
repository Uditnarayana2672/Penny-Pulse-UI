# Penny Pulse — UI

React 19 · Vite · TypeScript · Tailwind v4 · TanStack Query · react-router v8.
Installable PWA for ~4 users (UDIT + brothers). **Phase 1 only.**

Owns rendering, local form state, navigation and copy.
Owns no business rules, no money math, no tenancy, no schema.

## Commands

```bash
npm install
npm run dev          # port 5173, proxies /api to http://localhost:8000
npm run typecheck    # tsc -b --noEmit
npm run lint         # oxlint
npm run build        # tsc -b && vite build
```

No test runner is installed. `typecheck` and `lint` are the whole safety net, so they are
not optional before saying something works.

## The five that are unrecoverable

1. **The client owns no rules.** Which period a transaction belongs to, what safe-to-spend
   is, whether a category may hold a limit, what a bucket target comes to — all decided by
   the API and read from the response. A number computed in two places drifts, and the
   version the user sees is the wrong one. Format what arrives; never re-derive it.
2. **Supabase is authentication only** (delta D1). `supabase.auth.*` and nothing else.
   Never `supabase.from(...)`. The publishable key ships inside this bundle and is
   worthless by design — every row comes through FastAPI, because that is where tenancy
   and money rules live. A feature that seems to need table access needs an endpoint.
3. **Money is integer paise, always positive.** Never a float, never a rupee string in
   state. `formatMinor` to display, `parseToMinor` to read an input. Sign lives in
   `direction`. Note `parseToMinor('0')` returns `0`, which is falsy — compare with
   `=== null`, or a zero amount silently becomes "no amount".
4. **Ids are client-generated UUIDv7 and must stay stable across retries.** `uuidv7()`
   from `@/lib/ids`. Generate once, memoise, reuse — a retried POST carrying fresh ids is
   a second write, not a replay, and the server has no way to tell.
5. **Branch on `error.code`, never on `error.message`.** `ApiError` carries a stable
   `code` and an optional `field`; the message is for logs. Copy is ours, and a reworded
   server message must not change what a user reads.

## Design tokens: two tiers, and they are not interchangeable

`src/index.css` is the whole design system. Tailwind v4 is configured in CSS — **there is
no `tailwind.config.js`, do not create one.**

| Tier | Declared in | Used as |
|---|---|---|
| Colours and fonts | `@theme` | Tailwind utilities — `bg-brand`, `text-spend`, `text-on-brand` |
| Surfaces and borders | `@layer base :root` | Inline style only — `style={{ background: 'var(--surface-soft)' }}` |

`bg-surface-soft` does not exist and never will; the second tier is not compiled into
utilities. **`bg-brand` must always be paired with `text-on-brand`** — brand is near-white
`#F2F2F3`, so `text-white` on it is invisible.

Palette, type and spacing come from `Budget tracker mobile app/Penny pulse mobile.dc.html`,
screen by screen. Dark only: the prototype defines no light values, and inventing a light
counterpart means two designs to keep honest. `profile.theme` exists for when that changes.

Icons are the Tabler webfont. `category_template.icon` holds generic tokens
(`utensils`, `cart`, `film`) that are **not** Tabler class names — always go through
`iconClass()` in `@/lib/icons`, or the glyph renders as an empty box.

## Boring code

Named exports only, no `export default` anywhere. `@/` alias imports, never relative.
Separate `import type` statements (`verbatimModuleSyntax`). String-literal union state
machines over booleans (`type Step = 'welcome' | 'income' | ...`). Explicit `=== null`, not
truthiness. Declarative `<Navigate replace />` at render time over `useNavigate()` in an
effect — `useNavigate` is for genuine user-initiated moves.

**`strict` is not enabled** in `tsconfig.app.json`. Type safety here is discipline, not the
compiler: annotate props, avoid `any`, and do not assume an unchecked value is non-null.
`noUnusedLocals` and `noUnusedParameters` *are* on, so an unused variable fails the build.

A file that exports a component may export nothing else — `react/only-export-components`
is a real constraint, not a style preference. Split shared functions and constants into
their own module, as `authContext.ts` and `accountDraft.ts` already do.

Comments explain *why*, and cite the decision ID (`D1`, `D3`, `FR-130`) when one applies.
This is the most distinctive trait of both this project and the backend; code without it
looks out of place here.

## Structure

`src/api/<resource>.ts` — one function per endpoint, mirroring the backend's routers. A
screen imports from there and nowhere else; no component calls `fetch`.
`src/types/api.ts` — every wire type, `snake_case`, matching the API exactly.
`src/screens/<Screen>.tsx` — one screen, owning its state. Multi-step screens put their
steps in `src/screens/<screen>/`.
`src/lib/` — pure helpers, no React.

Query keys live in `src/lib/queryClient.ts` so an invalidation after a save cannot miss a
screen.

## Ask before

Adding a dependency · adding a state manager or a second context provider · changing the
token system or adding a Tailwind config · touching auth, the API client or the session ·
adding a route · rendering a number the API did not send.

One message to ask. A day to reverse.

## Do not

Show a balance — there is no balance column in Phase 1 and displaying one means owning its
correctness forever (D3) · recompute a local date or a budget period on the client, where a
phone with a wrong timezone silently moves spending into the wrong month · cache an API
response in the service worker, because a stale safe-to-spend is a wrong number shown
confidently · build Phase 2+ screens because their types exist · add a component library.

## Where the rest lives

| File | When |
|---|---|
| `../penny pulse backend/.claude/rules/api.md` | The contract this app consumes — envelope, auth, idempotency |
| `../penny pulse backend/CLAUDE.md` | Anything about what the server owns |
| `../ARD-v2-Decisions-Delta.md` | "Why is it built this way" — D1, D3, D5, D6 all shape this app |
| `../Budget tracker mobile app/Penny pulse mobile.dc.html` | What a screen should look like |
| `../Budget tracker mobile app/spec.txt` | Exact request and response bodies per screen |

Precedence: **this file → the backend's `.claude/rules/` → decisions delta → Phase 1 spec**.

This project's failure mode is reimplementing a backend rule in a component.
