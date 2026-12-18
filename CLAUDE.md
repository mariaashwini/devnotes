# DevNotes

DevNotes is a small blog: signed-in users write Markdown posts, comment on posts and tag them; anyone can read.
It is a learning project built in five feature PRs, practising TypeORM relations, secure auth basics,
cursor pagination and the full PR/CI/review loop.

## Stack

- `/backend`: Nest.js + TypeORM + MariaDB (`mysql2`)
- `/frontend`: React + Vite + TypeScript + Ant Design + React Query
- Node 26 (see `.nvmrc`)
- Tests: Vitest (unit and e2e) with Supertest, not Jest
- Lint: oxlint, not ESLint
- The backend uses ES modules: relative imports end in `.js`

## Docs

docs/ is the source of truth. Read the relevant sections before each task. Requirement IDs (FR-x, NFR-x) go in test names and PR descriptions.

- `docs/requirements.md`: what the app must do (screens, FR/NFR IDs, validation rules)
- `docs/technical-design.md`: how it is built (folders, data model, API, auth, pagination, delivery plan)

## Backend rules

- One Nest module per feature (`auth`, `users`, `posts`, `comments`, `tags`).
- Controllers handle HTTP only; services hold the logic and database work.
- Validate every request with a DTO.
- Return response DTOs, never entities.
- Never use `synchronize: true`; every schema change is a migration.
- Every `CREATE TABLE` in a migration must set `DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci` (TypeORM's generator leaves it out, so add it by hand).
- The author always comes from the token, never the request body.
- Parameterised queries only; never build SQL by joining strings with user input.

## Frontend rules

- Use Ant Design components; no hand-written CSS frameworks.
- Post bodies render only through `components/Markdown.tsx`.
- Form rules come from `utils/validation.ts`.

## Code style

- Write simple code a fresher can understand: small functions, clear names, plain if/else over clever one-liners, no abstractions until needed, short comments that explain why. Never drop a security or validation check to make code simpler.

## Workflow rules

- Do only the task I give you.
- Don't commit or push unless I ask.
- Run lint and tests before saying a task is done:
  - backend: `npm run lint`, `npm test`, `npm run test:e2e`
  - frontend: `npm run lint`, `npm test`, `npm run build`
- Never commit `.env`.
