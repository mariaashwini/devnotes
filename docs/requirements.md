# DevNotes: Requirements

Dec 9, 2026 · @Ashwini

DevNotes is a small blog where signed-in users write Markdown posts, comment on posts and tag them; anyone can read. This document says what the app must do. The technical document says how.

## Scope

DevNotes is a learning project, built in about 8–9 hours in five feature PRs with Nest.js, React and MariaDB.

**Goals**

- Practise TypeORM relations: one-to-many, many-to-one and many-to-many
- Practise secure basics: login, password hashing, validation, rate limiting
- Practise cursor-based pagination
- Practise the full delivery loop: small PRs, CI, review

**Users**

| Who | Can do |
| --- | --- |
| Visitor (not signed in) | Read posts, comments, tags and the user list; register; sign in |
| Signed-in user | Everything a visitor can, plus write posts, comment, and delete their own posts |

**Out of scope:** editing posts, editing or deleting comments, password reset, user profiles, roles or admins, search, likes, image uploads, refresh tokens.

## Screens and navigation

The header shows the menu (Posts, Tags, Users) on every page. On the right it shows **Sign in / Register** for visitors, or the username and **Sign out** for signed-in users.

| Screen | URL | Who | What it does |
| --- | --- | --- | --- |
| Register | `/register` | Visitor | Create an account with username and password, then sign in automatically |
| Sign in | `/login` | Visitor | Sign in with username and password |
| Post list | `/` | Everyone | Newest posts first: title, author, date, tags. **Load more** button. **New post** button for signed-in users |
| Post detail | `/posts/:id` | Everyone | Title, author, date, tags, body rendered from Markdown, comments oldest first. Comment box for signed-in users. **Delete** for the author |
| New post | `/posts/new` | Signed-in | Title, body (Markdown) with a preview, tags input such as `nestjs, typescript` |
| Tag list | `/tags` | Everyone | Tags A–Z with post counts. **Load more** button |
| Posts for a tag | `/tags/:name` | Everyone | Same as the post list, filtered to one tag. **Load more** button |
| User list | `/users` | Everyone | Usernames A–Z with join date. **Load more** button |

A visitor who opens `/posts/new` is sent to `/login` and returned to the form after signing in.

## Functional requirements

Each requirement has an ID for PRs and tests to refer to. The acceptance criteria are the tests that prove it works.

**Accounts (PR 2)**

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| FR-1 | A visitor can register with a username and password | Valid input creates the account and signs the user in. A taken username shows "Username already taken" (409). Invalid input shows the field's error (400) |
| FR-2 | A user can sign in | Correct details sign the user in. Wrong username or password both show the same message: "Invalid username or password" (401) |
| FR-3 | A user can sign out | The header switches back to Sign in / Register |
| FR-4 | Signed-in actions need a valid session | Writing without signing in, or with an expired session, returns 401 and the app sends the user to Sign in |
| FR-5 | Anyone can see the user list | Usernames A–Z, 20 at a time, with Load more |

**Posts (PR 3)**

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| FR-6 | A signed-in user can create a post | The post saves with the signed-in user as author and opens its detail page. An empty title is rejected (400) |
| FR-7 | Anyone can see the post list | Newest first, 10 at a time. Load more adds the next 10 without duplicates or gaps, even if a new post is added meanwhile |
| FR-8 | Anyone can open a post | Body shows as formatted Markdown. Any HTML or script in the body is shown as text or removed, never run. Unknown ID shows "Post not found" (404) |
| FR-9 | An author can delete their own post | The post and its comments are deleted. Another user trying it gets 403. The Delete button shows only to the author |

**Comments (PR 4)**

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| FR-10 | A signed-in user can comment on any post | The comment appears under the post with the user's name and time. An empty comment is rejected (400) |
| FR-11 | Comments show under the post | Oldest first, all comments shown (not paginated) |

**Tags (PR 5)**

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| FR-12 | Posts can have tags | Tags typed as `NestJS, typescript, nestjs` are saved as `nestjs`, `typescript`: lowercase, trimmed, no duplicates. Existing tags are reused, not duplicated |
| FR-13 | Anyone can see the tag list | Tags A–Z with post counts, 20 at a time, with Load more |
| FR-14 | Anyone can see posts for a tag | Same as the post list, filtered to that tag. Each post still shows all of its tags. An unknown tag shows "No posts with this tag" |

## Validation rules

The backend enforces every rule and returns 400 with a message per field. The frontend checks the same rules before sending, to show errors early. Fields not listed here are rejected.

| Field | Rules | Error message |
| --- | --- | --- |
| Username | Required; 3–30 characters; letters, numbers and `_` only; stored in lowercase; unique | "Username must be 3–30 letters, numbers or underscores" |
| Password | Required; 8–72 characters and at most 72 bytes; not shown in any response or log | "Password must be 8–72 characters (max 72 bytes)" |
| Post title | Required; 3–200 characters after trimming | "Title must be 3–200 characters" |
| Post body | Required; 1–20,000 characters; Markdown | "Body is required (max 20,000 characters)" |
| Tags | Optional; up to 5 per post; each 2–30 characters; lowercase letters, numbers and `-` | "Up to 5 tags, each 2–30 letters, numbers or hyphens" |
| Comment | Required; 1–2,000 characters after trimming | "Comment must be 1–2,000 characters" |
| Page size (`limit`) | Optional; 1–50; default 10 for posts, 20 for tags and users | "limit must be between 1 and 50" |
| IDs in URLs | Must be a valid UUID | 400 "Invalid id" (not 500) |

Sign-in only checks that both fields are filled in ("Username is required", "Password is required"), with generous caps of 100 characters for the username and 200 for the password ("Username is too long", "Password is too long"), so oversized input is refused early.

The password maximum is 72 because bcrypt, the hashing method, ignores anything after the first 72 bytes. Most characters are 1 byte, but letters such as "é" take 2 bytes in UTF-8, so a password must also be at most 72 bytes.

## Non-functional requirements

**Security**

| ID | Requirement |
| --- | --- |
| NFR-1 | Passwords are stored only as bcrypt hashes, never in plain text |
| NFR-2 | Signed-in requests carry a signed token that expires after 1 hour |
| NFR-3 | Sign-in and register are limited to 5 attempts per minute per IP; other endpoints to 100 per minute |
| NFR-4 | Markdown is rendered without raw HTML and sanitized, so posts cannot run scripts |
| NFR-5 | The API accepts requests only from the DevNotes frontend address (CORS) and sends security headers |
| NFR-6 | Error responses never include stack traces, SQL or internal details |
| NFR-7 | Secrets (database password, token secret) live only in environment variables, never in the repository |

**Pagination**

| ID | Requirement |
| --- | --- |
| NFR-8 | Post list, posts for a tag, tag list and user list use cursor pagination with a Load more button |
| NFR-9 | Load more never shows a duplicate or skips an item, even when new posts are added between clicks |
| NFR-10 | When there is nothing more to load, the Load more button is hidden |

**Performance**

| ID | Requirement |
| --- | --- |
| NFR-11 | Each list request runs a fixed number of queries, whatever the page size (no N+1) |
| NFR-12 | List endpoints respond in under 300 ms locally with 10,000 posts |

## UI mock-ups

These wireframes show the layout and content of each screen, not the final colours or fonts. Sample data is made up.

&#91;embedded content: Post list · signed in as ravi\]

Clicking a title opens the post; clicking a tag opens that tag's posts. Visitors see Sign in / Register instead of the username, and no New post button.

&#91;embedded content: Post detail · viewed by its author\]

Delete asks "Delete this post and its comments?" before deleting. A new comment appears at the bottom of the list without reloading the page.

&#91;embedded content: New post · title too short\]

Preview shows the body rendered exactly as the post page will show it. Publish stays disabled while any field has an error; if the server rejects the post anyway, its messages appear under the same fields.

&#91;embedded content: Tag list (left) and posts for a tag (right)\]

The User list (`/users`) has the same layout as the tag list: usernames A–Z with their join date and Load more.

&#91;embedded content: Sign in (left) and Register (right)\]

"Ravi" is taken because usernames are stored in lowercase and "ravi" already exists. A failed sign-in shows one message under the button, "Invalid username or password", without saying which one was wrong.

## Decisions and known limitations

| Decision | Choice | Reason |
| --- | --- | --- |
| Login | Username + password, token-based | Real authorship; practise auth securely |
| Pagination | Cursor, "Load more" | No duplicates or gaps when new posts arrive |
| Paginated lists | Posts, posts for a tag, tags, users | Lists that grow without limit |
| Comments | Not paginated | Few per post in this project |
| Post body | Markdown, sanitized | Richer posts; practise XSS protection |
| Deleting a post | Deletes its comments | Comments mean nothing without the post |
| Deleting a user | Not offered | Out of scope |

**Known limitations:** there is no password reset or account deletion, and sessions end after 1 hour without a refresh. Since the token is kept in the browser, a script injected into the page could read it; NFR-4 (sanitized Markdown) is what prevents that.
