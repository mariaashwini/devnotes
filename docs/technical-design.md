# DevNotes: Technical Design

Dec 9, 2026 · @Ashwini

DevNotes runs as a React app calling a Nest.js REST API backed by MariaDB, with token-based login and cursor pagination. This document explains how each requirement in DevNotes: Requirements is built.

## Architecture

&#91;embedded content: Request path · browser to database\]

A request that fails any check stops there with an error (429, 400 or 401) and never reaches the database. Read endpoints skip the AuthGuard.

## Stack and structure

One repository holds both apps, so one PR can change the API and the screen together.

| Part | Choice | Packages |
| --- | --- | --- |
| Backend | Nest.js, Node 26 (ES modules) | `@nestjs/config`, `class-validator`, `class-transformer` |
| Database | MariaDB 11 via TypeORM | `@nestjs/typeorm`, `typeorm`, `mysql2` |
| Auth | JWT access token, bcrypt hashes | `@nestjs/jwt`, `bcrypt` |
| Security | Headers, rate limiting | `helmet`, `@nestjs/throttler` |
| Frontend | React + Vite + TypeScript | `react-router-dom`, `@tanstack/react-query` |
| UI components | Ant Design | `antd`, `@ant-design/icons` |
| Markdown | Render without raw HTML, then sanitize | `react-markdown`, `rehype-sanitize` |
| Tests | Vitest unit and e2e tests, Supertest | Included with Nest |

**Environment variables** (read through `@nestjs/config`; the app refuses to start if one is missing)

| Variable | Example (local) | Used for |
| --- | --- | --- |
| `DB_HOST`, `DB_PORT` | `127.0.0.1`, `3306` | Database address |
| `DB_USER`, `DB_PASSWORD`, `DB_NAME` | `devnotes`, `devnotes`, `devnotes` | Database login |
| `JWT_SECRET` | 32+ random characters | Signing tokens |
| `JWT_EXPIRES_IN` | `1h` | Token lifetime |
| `FRONTEND_URL` | `http://localhost:5173` | CORS allowed origin |
| `VITE_API_URL` (frontend) | `http://localhost:3000` | Where the React app sends requests |

**Folders and files**

```
devnotes/
├── .github/workflows/ci.yml
├── docker-compose.yml                 # MariaDB for local development
├── docker/
│   └── mariadb-init/
│       └── 01-create-test-db.sql      # creates devnotes_test for e2e tests on first start
├── CLAUDE.md                          # project rules for Claude Code
├── backend/
│   ├── .env.example                   # every variable, with safe example values
│   ├── .env.test.example              # e2e overrides (DB_NAME=devnotes_test)
│   ├── package.json
│   ├── vitest.config.ts               # unit tests (*.spec.ts)
│   ├── vitest.config.e2e.ts           # e2e tests (*.e2e-spec.ts)
│   ├── src/
│   │   ├── main.ts                    # creates the app, calls configureApp, listens
│   │   ├── configure-app.ts           # helmet, CORS, global ValidationPipe, error filter (shared with e2e)
│   │   ├── app.module.ts              # ConfigModule, TypeOrmModule, ThrottlerModule, feature modules
│   │   ├── app.module.spec.ts         # NFR-3: the global 100-per-minute throttler
│   │   ├── data-source.ts             # DataSource for the TypeORM migration CLI
│   │   ├── config/
│   │   │   └── env.validation.ts      # fails startup if a variable is missing
│   │   ├── migrations/                # one generated file per schema change, e.g.
│   │   │   └── <timestamp>-CreateUsers.ts
│   │   ├── common/
│   │   │   ├── pagination/
│   │   │   │   ├── cursor.ts          # encodeCursor / decodeCursor
│   │   │   │   ├── cursor.spec.ts
│   │   │   │   ├── page-query.dto.ts  # ?cursor & ?limit validation
│   │   │   │   └── page.type.ts       # Page<T> = { items, nextCursor }
│   │   │   ├── database/
│   │   │   │   ├── is-duplicate-entry.ts            # true for MariaDB ER_DUP_ENTRY errors
│   │   │   │   ├── database-time-zone.check.ts      # refuses to start unless the database is in UTC
│   │   │   │   └── database-time-zone.check.spec.ts
│   │   │   ├── decorators/
│   │   │   │   └── current-user.decorator.ts
│   │   │   └── filters/
│   │   │       └── database-exception.filter.ts   # ER_DUP_ENTRY → 409, others → 500
│   │   ├── auth/
│   │   │   ├── auth.module.ts
│   │   │   ├── auth.controller.ts         # POST /auth/register, POST /auth/login, GET /auth/me
│   │   │   ├── auth.service.ts            # hashing, password check, token signing
│   │   │   ├── auth.service.spec.ts
│   │   │   ├── auth.guard.ts              # verifies the Bearer token, sets req.user
│   │   │   ├── auth-user.type.ts          # { id, username } from the token
│   │   │   └── dto/
│   │   │       ├── register.dto.ts
│   │   │       ├── register.dto.spec.ts
│   │   │       ├── login.dto.ts
│   │   │       └── auth-response.dto.ts   # { accessToken, user }
│   │   ├── users/
│   │   │   ├── users.module.ts
│   │   │   ├── users.controller.ts        # GET /users
│   │   │   ├── users.service.ts
│   │   │   ├── users.service.spec.ts
│   │   │   ├── user.entity.ts
│   │   │   └── dto/
│   │   │       └── user-response.dto.ts
│   │   ├── posts/
│   │   │   ├── posts.module.ts
│   │   │   ├── posts.controller.ts        # GET /posts, GET /posts/:id, POST /posts, DELETE /posts/:id
│   │   │   ├── posts.service.ts           # cursor query, ownership check on delete
│   │   │   ├── posts.service.spec.ts
│   │   │   ├── post.entity.ts
│   │   │   └── dto/
│   │   │       ├── create-post.dto.ts
│   │   │       ├── list-posts-query.dto.ts    # cursor, limit, tag
│   │   │       ├── post-summary.dto.ts
│   │   │       └── post-detail.dto.ts
│   │   ├── comments/
│   │   │   ├── comments.module.ts
│   │   │   ├── comments.controller.ts     # POST /posts/:id/comments
│   │   │   ├── comments.service.ts
│   │   │   ├── comment.entity.ts
│   │   │   └── dto/
│   │   │       ├── create-comment.dto.ts
│   │   │       └── comment-response.dto.ts
│   │   └── tags/
│   │       ├── tags.module.ts
│   │       ├── tags.controller.ts         # GET /tags
│   │       ├── tags.service.ts            # normalise names, find-or-create
│   │       ├── tags.service.spec.ts
│   │       ├── tag.entity.ts
│   │       └── dto/
│   │           └── tag-summary.dto.ts
│   └── test/
│       ├── setup-e2e.ts                   # refuses to run unless DB_NAME ends in _test
│       ├── helpers/
│       │   ├── test-app.ts                # boots the app, runs migrations, clears tables
│       │   ├── test-db-guard.ts           # assertTestDatabaseName: DB_NAME must end in _test
│       │   ├── auth.helper.ts             # registers a user, returns its token
│       │   └── secrets.helper.ts          # fails a test if a response contains a password hash
│       ├── test-db-guard.e2e-spec.ts
│       ├── auth.e2e-spec.ts
│       ├── users.e2e-spec.ts
│       ├── timestamps.e2e-spec.ts         # join dates stay right with Node outside UTC
│       ├── security.e2e-spec.ts
│       ├── posts.e2e-spec.ts
│       ├── comments.e2e-spec.ts
│       └── tags.e2e-spec.ts
└── frontend/
    ├── .env.example                       # VITE_API_URL
    ├── index.html
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── main.tsx                       # ConfigProvider + App (Ant Design), QueryClientProvider, BrowserRouter
        ├── App.tsx                        # routes
        ├── theme.ts                       # Ant Design theme tokens (colours, radius, font)
        ├── api/
        │   ├── client.ts                  # fetch wrapper: base URL, token header, ApiError, 401 handling
        │   ├── types.ts                   # User, Page<T>, PostSummary, PostDetail, Comment, TagSummary
        │   ├── auth.api.ts
        │   ├── users.api.ts
        │   ├── posts.api.ts
        │   ├── comments.api.ts
        │   └── tags.api.ts
        ├── auth/
        │   ├── AuthContext.tsx            # AuthProvider: token + user, signIn, signOut, check on page load
        │   ├── AuthContext.spec.tsx       # FR-3: sign out clears the session
        │   ├── useAuth.ts                 # the context and the useAuth() hook
        │   ├── session.ts                 # reads and writes token + user in localStorage
        │   └── RequireAuth.tsx            # redirects visitors to /login?next=
        ├── hooks/
        │   ├── useCursorList.ts           # generic useInfiniteQuery for every cursor list; nextCursor null = no next page
        │   ├── useCursorList.spec.ts
        │   ├── usePosts.ts                # useInfiniteQuery, usePost, useCreatePost, useDeletePost
        │   ├── useComments.ts             # useAddComment
        │   ├── useTags.ts
        │   └── useUsers.ts
        ├── components/
        │   ├── AppLayout.tsx              # Layout + Header with Menu and sign-in state
        │   ├── PostCard.tsx               # Card with title, author, date, tags, comment count
        │   ├── TagChip.tsx                # Tag that links to /tags/:name
        │   ├── LoadMore.tsx               # shared Load more Button
        │   ├── LoadMore.spec.ts           # NFR-10: no button without a next page
        │   ├── Markdown.tsx               # react-markdown + rehype-sanitize
        │   ├── CommentList.tsx
        │   └── CommentForm.tsx
        ├── pages/
        │   ├── PostListPage.tsx
        │   ├── PostDetailPage.tsx
        │   ├── NewPostPage.tsx
        │   ├── TagListPage.tsx
        │   ├── TagPostsPage.tsx
        │   ├── UserListPage.tsx
        │   ├── LoginPage.tsx
        │   ├── RegisterPage.tsx
        │   └── NotFoundPage.tsx           # catch-all route
        └── utils/
            ├── parseTags.ts               # split on commas, trim, lowercase, dedupe
            ├── redirect.ts                # loginPathFor, safeNextPath (blocks open redirects)
            ├── redirect.spec.ts
            ├── date.ts                    # formatDate: "8 Dec 2026"
            ├── validation.ts              # form rules matching the backend DTO limits
            └── validation.spec.ts
```

Each backend feature folder follows the same pattern: `*.module.ts` wires it up, `*.controller.ts` handles HTTP only, `*.service.ts` holds the logic and database work, `*.entity.ts` defines the table, and `dto/` holds request and response shapes.

The backend uses ES modules: relative imports end in `.js`, e.g. `import { PostsService } from './posts.service.js'`.

## Data model

Five tables: four entities plus the `post_tags` linking table. All tables use the `utf8mb4` character set so any language and emoji can be stored. IDs are UUIDs generated by TypeORM. Every schema change is a migration; `synchronize` stays off.

**users**

| Column | Type | Rules |
| --- | --- | --- |
| `id` | UUID | Primary key |
| `username` | VARCHAR(30) | Unique, stored lowercase |
| `password_hash` | VARCHAR(60) | bcrypt hash; `select: false`, so normal queries never load it |
| `created_at` | DATETIME(6) | Set on insert |

**posts**

| Column | Type | Rules |
| --- | --- | --- |
| `id` | UUID | Primary key |
| `title` | VARCHAR(200) | Required |
| `body` | MEDIUMTEXT | Markdown, up to 20,000 characters |
| `author_id` | UUID | FK → users, `ON DELETE RESTRICT` |
| `created_at` | DATETIME(6) | Index on (`created_at`, `id`) for the cursor query |

**comments**

| Column | Type | Rules |
| --- | --- | --- |
| `id` | UUID | Primary key |
| `text` | TEXT | Up to 2,000 characters |
| `post_id` | UUID | FK → posts, `ON DELETE CASCADE` |
| `author_id` | UUID | FK → users, `ON DELETE RESTRICT` |
| `created_at` | DATETIME(6) | Set on insert |

**tags**

| Column | Type | Rules |
| --- | --- | --- |
| `id` | UUID | Primary key |
| `name` | VARCHAR(30) | Unique, lowercase |

**post\_tags**

| Column | Type | Rules |
| --- | --- | --- |
| `post_id` | UUID | FK → posts, `ON DELETE CASCADE`; part of primary key |
| `tag_id` | UUID | FK → tags, `ON DELETE CASCADE`; part of primary key |

**Design notes**

- **Body is MEDIUMTEXT, not TEXT.** TEXT holds 65,535 *bytes*. In `utf8mb4` one character can take 4 bytes, so 20,000 characters can need 80,000 bytes.
- **Timestamps are UTC.** `DATETIME` has no time zone, so the app fixes one: the TypeORM options set `timezone: 'Z'`, which makes mysql2 read and write `DATETIME` values as UTC (without it, they shift by the Node process's offset). `created_at` is filled in by MariaDB (`DEFAULT CURRENT_TIMESTAMP(6)`) in its own session time zone, so **the database must run in UTC too**: `docker-compose.yml` and CI start MariaDB with `--default-time-zone=+00:00` (or, for a native MariaDB install, add `default_time_zone='+00:00'` under `[mysqld]` in my.ini and restart MariaDB), and `DatabaseTimeZoneCheck` makes the app refuse to start if the session time zone isn't UTC.
- **`DATETIME(6)`** stores microseconds, so two posts almost never share a timestamp. The cursor still uses `id` as a tie-breaker for when they do.
- **Foreign-key indexes** are created by MariaDB automatically. The only extra index is (`created_at`, `id`) on posts, which makes the newest-first query fast.
- **Deleting a post** removes its comments and its `post_tags` rows through `CASCADE`. Tags themselves stay, even if no post uses them any more.
- **`password_hash` uses `select: false`**, so a careless `find()` can never return it in an API response. Only the login query asks for it explicitly.

## API endpoints

All endpoints are JSON. "Auth" means the request needs an `Authorization: Bearer <token>` header. Read endpoints are public.

| Method | Path | Auth | Request | Success | Errors | Req. |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/auth/register` | – | `{ username, password }` | 201 `{ accessToken, user }` | 400, 409, 429 | FR-1 |
| POST | `/auth/login` | – | `{ username, password }` | 200 `{ accessToken, user }` | 400, 401, 429 | FR-2 |
| GET | `/auth/me` | Yes | – | 200 `user` | 401 | FR-4 |
| GET | `/users` | – | `?cursor&limit` | 200 `Page<User>` | 400 | FR-5 |
| GET | `/posts` | – | `?cursor&limit&tag` | 200 `Page<PostSummary>` | 400 | FR-7, FR-14 |
| GET | `/posts/:id` | – | – | 200 `PostDetail` | 400, 404 | FR-8, FR-11 |
| POST | `/posts` | Yes | `{ title, body, tags[] }` | 201 `PostDetail` | 400, 401 | FR-6, FR-12 |
| DELETE | `/posts/:id` | Yes, author | – | 204 | 401, 403, 404 | FR-9 |
| POST | `/posts/:id/comments` | Yes | `{ text }` | 201 `Comment` | 400, 401, 404 | FR-10 |
| GET | `/tags` | – | `?cursor&limit` | 200 `Page<TagSummary>` | 400 | FR-13 |

**Response shapes**

```ts
type User = { id: string; username: string; createdAt: string };

type Page<T> = { items: T[]; nextCursor: string | null }; // null = nothing more

type PostSummary = {          // list items: no body, to keep lists small
  id: string; title: string; createdAt: string;
  author: { id: string; username: string };
  tags: string[];             // ALL tags of the post, even when filtering by one
  commentCount: number;
};

type PostDetail = Omit<PostSummary, 'commentCount'> & {
  body: string;               // raw Markdown; the frontend renders it
  comments: Comment[];        // oldest first
};

type Comment = { id: string; text: string; createdAt: string;
                 author: { id: string; username: string } };

type TagSummary = { name: string; postCount: number };
```

Responses are built with response DTOs or mapping functions, never by returning entities directly. That keeps fields like `password_hash` out of the API even if an entity changes.

## Authentication

Login returns a signed JWT that is valid for 1 hour. A guard checks it on every write endpoint. We use `@nestjs/jwt` with our own small guard instead of Passport, because it has fewer moving parts to learn.

**Register and login**

1. `POST /auth/register` validates the DTO, lowercases the username, and hashes the password with `bcrypt.hash(password, 12)`.
2. The user is inserted. If the username is taken, the unique index rejects it and the auth service catches that duplicate-key error and returns 409 "Username already taken". Checking first and then inserting is not enough on its own, because two requests can arrive at the same moment.
3. `POST /auth/login` loads the user with `password_hash` (explicitly selected) and compares with `bcrypt.compare`. An unknown username and a wrong password both return the same 401 message.
   - **Timing protection:** when the username doesn't exist, the service still runs one `bcrypt.compare`, against `DUMMY_HASH` (a cost-12 hash of random bytes). Otherwise an unknown username would answer in a few milliseconds and a wrong password in about 250 ms, and the difference would reveal which usernames exist. A unit test checks that `DUMMY_HASH` uses the same cost as `BCRYPT_COST`, so raising one without the other fails.
4. Both endpoints return `{ accessToken, user }`. The token payload is `{ sub: userId, username }`, signed with `JWT_SECRET`, expiring after `JWT_EXPIRES_IN`.

**Protecting endpoints**

```ts
@UseGuards(AuthGuard)                 // reads the Bearer token, verifies it, sets req.user
@Post()
create(@CurrentUser() user: AuthUser, @Body() dto: CreatePostDto) {
  return this.posts.create(user.id, dto);   // author comes from the token, never the body
}
```

- The author of a post or comment always comes from the token, never from the request body. That way nobody can post as someone else.
- Deleting a post checks `post.author.id === user.id` in the service and throws `ForbiddenException` (403) otherwise.

**Frontend**

- `AuthContext` keeps the token and user in `localStorage` so a page refresh keeps you signed in, and the API client adds the `Authorization` header to every request.
- **401 handling** in `api/client.ts`, three cases:
  1. A 401 on a request that sent a token means the session expired: the client clears the token and user and goes to `/login?next=<current page>`. After signing in, the app returns to `next`, but only if it is a path inside the app (`safeNextPath`, which blocks open redirects).
  2. A 401 from `POST /auth/login` never redirects: it means a wrong username or password, and the sign-in form shows "Invalid username or password" itself.
  3. A 401 from `GET /auth/me`, the check on page load, signs the user out without redirecting, so a visitor with an old token just sees the page signed out (`RequireAuth` still sends them to sign in on protected pages).
  A 401 on a request that sent no token is left to the page.
- `RequireAuth` wraps `/posts/new`, so visitors are redirected before the form loads.
- Sign out just clears the stored token. Tokens can't be revoked before they expire; that's an accepted limitation of a 1-hour token without refresh.
- **Known trade-off: the token is in `localStorage`.** Any script running on the page could read it, so a cross-site scripting (XSS) hole would leak sessions. The defence is NFR-4: post bodies, the only user-written HTML-like content, render only through `components/Markdown.tsx` (`react-markdown` with raw HTML disabled, then `rehype-sanitize`), never with `dangerouslySetInnerHTML`. An `httpOnly` cookie would hide the token from scripts, but it needs CSRF protection and cookie settings that this project doesn't cover.
- `safeNextPath` also refuses `/login` and `/register` (with any sub-path, query string or hash, in any letter case) as `next`, so signing in never sends the user back to a sign-in page.

## Cursor pagination

Each list asks for "the next N items after this one" instead of "page 3", so new posts arriving between clicks never cause duplicates or gaps. The cursor is an opaque string the client sends back unchanged.

| List | Sort order | Cursor holds | Default / max `limit` |
| --- | --- | --- | --- |
| Posts, posts for a tag | `created_at DESC, id DESC` | `{ createdAt, id }` of the last item | 10 / 50 |
| Tags | `name ASC` | `{ name }` | 20 / 50 |
| Users | `username ASC` | `{ username }` | 20 / 50 |

**How it works**

1. The cursor is the last item's sort values, JSON-encoded and then base64url-encoded, e.g. `eyJjcmVhdGVkQXQiOi...`. A shared helper in `common/pagination` does the encoding and decoding; a cursor that doesn't decode, or is longer than 200 characters, returns 400 "Invalid cursor".
2. The query fetches `limit + 1` rows. If it gets the extra row, there's a next page: drop that row and encode the last kept item as `nextCursor`. Otherwise `nextCursor` is `null`.
3. Posts compare on two columns, because two posts can share a timestamp:

```ts
const qb = this.postRepo
  .createQueryBuilder('post')
  .leftJoinAndSelect('post.author', 'author')
  .leftJoinAndSelect('post.tags', 'tag')                  // all tags of each post
  .loadRelationCountAndMap('post.commentCount', 'post.comments')
  .orderBy('post.createdAt', 'DESC')
  .addOrderBy('post.id', 'DESC')
  .take(limit + 1);                                        // take, not limit: correct with joins

if (cursor) {
  qb.andWhere(
    '(post.createdAt < :at OR (post.createdAt = :at AND post.id < :id))',
    { at: cursor.createdAt, id: cursor.id },
  );
}
if (tag) {
  qb.innerJoin('post.tags', 'filterTag', 'filterTag.name = :tag', { tag }); // filter only
}
```

- **`take`, not `limit`:** with joined tags, one post comes back as several SQL rows. TypeORM's `take` first picks the right post IDs, then loads their relations. `limit` would cut rows, not posts.
- **Fixed query count:** this runs about three queries whatever the page size (IDs, posts with joins, comment counts), which meets NFR-11.
- **Tag counts:** the tag list uses the same pattern, with `loadRelationCountAndMap('tag.postCount', 'tag.posts')`.
- **Frontend:** React Query's `useInfiniteQuery` stores the pages and passes `nextCursor` back as `cursor`. The Load more button is shown only while `hasNextPage` is true.

## Validation, errors and security

**Validation:** one global pipe validates every request against its DTO. The rules come from the requirements doc's validation table.

```ts
// configure-app.ts (called by main.ts and the e2e tests)
app.use(helmet());
app.enableCors({ origin: [config.get('FRONTEND_URL')] }); // array: other origins get no CORS header
app.useGlobalPipes(new ValidationPipe({
  whitelist: true,              // strip fields the DTO doesn't declare
  forbidNonWhitelisted: true,   // ...and reject the request if any were sent
  transform: true,              // turn ?limit=10 into a number
}));
```

```ts
// create-post.dto.ts
export class CreatePostDto {
  @Transform(({ value }) => value?.trim())
  @IsString() @Length(3, 200)
  title: string;

  @IsString() @Length(1, 20000)
  body: string;

  @IsOptional() @IsArray() @ArrayMaxSize(5)
  @Transform(({ value }) => [...new Set((value ?? []).map((t: string) => t.trim().toLowerCase()))])
  @Matches(/^[a-z0-9-]{2,30}$/, { each: true })
  tags: string[] = [];
}
```

IDs in URLs go through `ParseUUIDPipe`, so `/posts/abc` returns 400 instead of reaching the database.

**Errors:** Nest's default shape is kept: `{ statusCode, message, error }`, where `message` is an array of field messages for 400s. One exception filter maps database errors:

| Database error | HTTP response |
| --- | --- |
| `ER_DUP_ENTRY` (any table) | 409 "Already exists" |
| Any other database error | 500 "Something went wrong" (details only in server logs) |

**Decision (409 messages):** the filter stays generic and always says "Already exists", because it cannot know which field was duplicated. In PR 2 the auth service catches the duplicate username itself and returns 409 "Username already taken", so the register form can show the message under the username field. Errors that are not database errors fall through to Nest's default handler, which also returns a generic 500 with no stack trace.

**Security measures**

| Req. | How it's built |
| --- | --- |
| NFR-1 | `bcrypt.hash(password, 12)`; `password_hash` has `select: false` |
| NFR-2 | `@nestjs/jwt`, `JWT_SECRET` from env, `expiresIn: '1h'` |
| NFR-3 | `ThrottlerModule` with a default limit of 100 per minute, applied to every route by a global `ThrottlerGuard` and counted per client per route (each endpoint has its own counter); `@Throttle({ default: { limit: 5, ttl: 60000 } })` on register and login |
| NFR-4 | `react-markdown` (raw HTML disabled by default) + `rehype-sanitize`; never `dangerouslySetInnerHTML` |
| NFR-5 | `enableCors({ origin: [FRONTEND_URL] })` and `helmet()`; the array form means only `FRONTEND_URL` gets an `Access-Control-Allow-Origin` header |
| NFR-6 | Production error filter returns generic messages; TypeORM query logging off in production |
| NFR-7 | `.env` in `.gitignore`; CI uses its own test values; the app checks required variables at startup |

**Note (reverse proxy):** the throttler counts requests per client IP. Behind a reverse proxy or load balancer every request comes from the proxy's IP, so set `app.set('trust proxy', 1)` in `main.ts` when deploying that way; Express then takes the client IP from `X-Forwarded-For`. Leave it off when the app is reached directly, or clients could fake their IP with that header.

SQL injection is covered by TypeORM's parameters (`:tag`, `:id` above). Never build a query by joining strings with user input.

## Frontend design

The frontend is a single-page React app. React Router handles the screens, React Query handles server data, and one API client handles tokens and errors.

| Route | Page | Data |
| --- | --- | --- |
| `/` | PostList | `useInfiniteQuery(['posts'])` → `GET /posts` |
| `/posts/new` | NewPost (inside `RequireAuth`) | `useMutation` → `POST /posts`, then go to the new post |
| `/posts/:id` | PostDetail | `useQuery(['post', id])`; adding a comment refreshes this query |
| `/tags` | TagList | `useInfiniteQuery(['tags'])` |
| `/tags/:name` | TagPosts | `useInfiniteQuery(['posts', { tag }])` |
| `/users` | UserList | `useInfiniteQuery(['users'])` |
| `/login`, `/register` | Login, Register | `useMutation`, then store the token in `AuthContext` |
| `*` (any other URL) | NotFound | None: Ant Design `Result` with status 404 and a link back to the post list |

**Shared pieces**

- **`api/client.ts`:** wraps `fetch` with `VITE_API_URL` and the `Authorization` header. It turns error responses into a typed `ApiError` (status plus field messages) and handles 401 centrally.
- **`LoadMore`:** one component used by all four paginated lists. It takes `hasNextPage`, `isFetchingNextPage` and `fetchNextPage`.
- **`Markdown`:** the only place post bodies are rendered: `<ReactMarkdown rehypePlugins={[rehypeSanitize]}>`. The New post Preview tab uses the same component, so the preview matches the real post exactly.
- **Form validation:** each form checks the same limits as the backend DTOs and shows errors under fields. Server 400 messages are mapped back to the same fields.
- **Tags input:** a plain text input; the form splits on commas, trims, lowercases and removes duplicates before sending.

**Ant Design**

All screens use Ant Design components instead of hand-written CSS. `main.tsx` wraps the app in `ConfigProvider` (theme from `theme.ts`) and Ant Design's `App` component, so `message` and `notification` work everywhere.

| Screen or piece | Ant Design components |
| --- | --- |
| Header (`AppLayout`) | `Layout`, `Layout.Header`, `Menu` (horizontal: Posts, Tags, Users), `Button`, `Typography.Text` |
| Post list, posts for a tag | plain `map()` in a vertical `Flex`, `Card`, `Tag`, `Button` (Load more), `Skeleton` while loading, `Empty` when there are no posts |
| Post detail | `Typography.Title`, `Tag`, `Popconfirm` on Delete, `Divider`, plain `map()` with `Flex`/`Typography` for comments, `Input.TextArea` + `Button` for a new comment |
| New post | `Form`, `Form.Item` with `rules`, `Input`, `Tabs` (Write / Preview), `Input.TextArea` with `showCount`, `Button` |
| Tag list, user list | plain `map()` in a vertical `Flex`, `Card` per row, `Typography.Text`, `Button` (Load more) |
| Sign in, Register | `Form`, `Input`, `Input.Password`, `Button`, `Alert` (with `title`) for "Invalid username or password" |
| Feedback | `message.success` after saving; `notification.error` for unexpected server errors |

- **Form validation:** `Form.Item` `rules` (`required`, `min`, `max`, `pattern`) come from `utils/validation.ts`, which uses the same limits as the backend DTOs. When the server returns a 400 or 409, `form.setFields()` puts its message under the matching field.
- **No `List`:** antd 6 deprecates `List` (it logs a warning in dev), and its replacement `Listy` is a virtualised list we don't need. Lists are a plain `items.map()` laid out with `Flex`, `Card` and `Typography`.
- **`Alert` uses `title`:** antd 6 renamed `Alert`'s `message` prop to `title`; `message` still works but logs a deprecation warning.
- **Tags input:** a plain `Input` with comma-separated tags, as in the requirements. `Select mode="tags"` would be a richer alternative, but it changes the agreed screen, so record that as a decision first if you want it.

## Testing and CI

Every acceptance criterion in the requirements doc becomes at least one automated test. Name each test after its ID, e.g. `FR-9: another user cannot delete a post (403)`, so reviewers can see which requirements are covered.

| Level | Tool | What it covers |
| --- | --- | --- |
| Unit | Vitest | Pure logic: cursor encode/decode, tag normalising, the post-ownership check |
| End-to-end (API) | Vitest + Supertest + real MariaDB | Every endpoint: success, validation errors, 401/403/404/409, pagination with no duplicates or gaps |
| Frontend | oxlint + TypeScript build + Vitest (`npm test`) | Type errors and lint rules; unit tests for pure logic with security or validation impact (`utils/redirect.ts`, `utils/validation.ts`); component tests are optional |

**E2E test setup:** run migrations once before all tests, and empty the tables before each test, so tests don't depend on each other. A small helper registers a user and returns its token, for tests that need to be signed in.

**Pagination test (NFR-9):** create 25 posts, fetch pages of 10, insert a new post between page 1 and page 2, and check that all 25 originals come back exactly once.

**CI changes** to the workflow in the practice guide: the backend job also needs these variables (test values only, not real secrets):

```yaml
    env:
      DB_HOST: 127.0.0.1
      DB_PORT: 3306
      DB_USER: devnotes
      DB_PASSWORD: devnotes
      DB_NAME: devnotes_test
      JWT_SECRET: ci-only-secret-not-used-anywhere-else-123
      JWT_EXPIRES_IN: 1h
      FRONTEND_URL: http://localhost:5173
```

The frontend job needs `VITE_API_URL` only if the build reads it at build time; it can be any placeholder URL in CI.

## Delivery plan

Five PRs, about 9 hours in total. Each PR delivers complete features (table, API, screen, tests) and names the requirement IDs it covers in its description.

| # | Branch | Builds | Covers | Time |
| --- | --- | --- | --- | --- |
| 1 | `chore/setup` | Both apps, MariaDB in Docker, TypeORM + migrations setup, env validation, helmet, CORS, global ValidationPipe, throttler, error filter, CI, CLAUDE.md, empty header and routes | NFR-5, NFR-6, NFR-7 | 1.5 h |
| 2 | `feat/auth-users` | Users table, register, login, AuthGuard, `/auth/me`, shared cursor helper, user list with Load more, Sign in / Register pages, AuthContext | FR-1 to FR-5, NFR-1 to NFR-3, NFR-8 to NFR-10 | 2.5 h |
| 3 | `feat/posts` | Posts table, create, list, detail, delete-own, Markdown rendering, post list and detail pages, New post form with preview | FR-6 to FR-9, NFR-4, NFR-11 | 2.5 h |
| 4 | `feat/comments` | Comments table, add comment, comments on detail, comment counts in the list | FR-10, FR-11 | 1 h |
| 5 | `feat/tags` | Tags and `post_tags` tables, tags on create, tag filter, tag list with counts, tag pages | FR-12 to FR-14 | 1.5 h |

The cursor helper is built once in PR 2, with its own tests, on the simplest list (users). PR 3 and PR 5 reuse it, which is where the time saving shows.
