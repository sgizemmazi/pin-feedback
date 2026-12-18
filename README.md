# Pin Feedback

A feedback tool for web agencies. Clients leave comments directly on their live website, an AI shows the requested change instantly, and approved changes are sent to GitHub as pull requests.

![Pin Feedback dashboard: comment queue, page preview and conversation with the AI](docs/images/dashboard.png)

## How it works

1. **Comment** – The client clicks any element on their site (using a browser extension) and writes what they want, e.g. *"Make this button red."*
2. **Preview** – The AI applies the change live on the client's screen.
3. **Approve** – The client clicks **Looks good** or **Not quite**.
4. **Pull request** – On approval, a GitHub pull request with the CSS change is opened automatically.
5. **Done** – Once the change is live, the comment closes by itself.

If the AI can't handle a request (new content, layout, features), it creates a task for a developer instead. Tasks can also be sent to Jira.

## What's inside

| App | What it does | Built with |
|---|---|---|
| `apps/extension` | Lets clients comment on their site and see previews | Chrome extension, TypeScript |
| `apps/dashboard` | Lets the agency follow comments, reply, manage tasks and set up projects | Angular |
| `apps/api` | Handles login, roles, comments, the AI and GitHub | NestJS, Prisma, PostgreSQL |

Roles: **admins** see every project, **developers** only their assigned projects, **clients** only their own site.

In the dashboard:

- **Projects** – comment queue, page screenshot and the conversation with the client and the AI.
- **My tasks** – everything assigned to you, grouped by status.
- **Admin** (admins only) – add projects (site, GitHub repo, Jira key), add people and choose who works on which project.

## Run it locally

Requirements: Node.js 20.19 or newer, Docker Desktop, Chrome.

```bash
npm install
cp apps/api/.env.example apps/api/.env
npm run db:up

cd apps/api
npx prisma migrate dev
npx prisma db seed
cd ../..

npm run dev:api                  # API: http://localhost:3000
npm run dev:dashboard            # Dashboard: http://localhost:4300
npm run demo -w apps/extension   # Demo site: http://localhost:5555
npm run build:extension          # Load apps/extension/dist in chrome://extensions
```

Demo accounts (password: `demo1234`):

- Admin: `admin@acme.studio`
- Developer: `deniz@acme.studio`
- Client: `maya@rivermere.co`

Optional keys in `apps/api/.env`:

- `ANTHROPIC_API_KEY` – uses Claude for the AI. Without it, a simple built-in fallback is used.
- `GITHUB_TOKEN` – opens real pull requests. Without it, approved changes become developer tasks.
- `JIRA_BASE_URL`, `JIRA_EMAIL`, `JIRA_API_TOKEN` – also creates every task as a Jira issue, for projects that have a Jira key.

Run the tests:

```bash
npm test
```

## Status

Working prototype, built as a learning project. Next steps are in [docs/roadmap.md](docs/roadmap.md).
