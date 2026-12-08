# Online Docs

A full-stack web app for writing, storing, importing and exporting rich-text documents. Users sign up, create documents in a Quill-based editor, import existing Word (`.docx`) files, and export documents to PDF.

## Features

- **Authentication**: email and password registration and login, with short-lived JWT access tokens and an httpOnly refresh-token cookie for silent re-login on page load
- **Rich-text editor**: headings, bold/italic/underline/strike, ordered and bullet lists, links, images and code blocks, powered by [Quill](https://quilljs.com/)
- **Document management**: create, open, edit, rename and delete documents from a sortable data grid ("My Documents")
- **Word import**: upload a `.docx` file (up to 10 MB); the server converts it to HTML with Mammoth and saves it as an editable document
- **PDF export**: download any document as a PDF from the editor
- **Document sharing**: each document can be shared with other registered users for collaboration. Collaborators cannot delete the document

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript, MUI, Tailwind CSS 4, React Aria / Untitled UI components, Zustand |
| Editor / export | Quill 2, `quill-to-pdf`, `file-saver` |
| Backend | Node.js, Express 5, `jsonwebtoken`, `cookie-parser`, `cors`, `multer`, `mammoth` |
| Database | PostgreSQL 15+ via Prisma ORM 8 (release candidate) |
| Password hashing | Node `crypto.scrypt` with a per-user salt |

## Project Structure

```
online-docs/
├── backend/
│   ├── server.js              # Express app and all routes
│   ├── auth/auth.js           # Password hashing, login, register, token generation/refresh
│   ├── middleware/
│   │   ├── middleware.js      # JWT access-token verification
│   │   └── fileUpload.js      # Multer config (.docx only, 10 MB, in memory)
│   ├── db-queries/queries.js  # Document CRUD queries
│   ├── src/prisma/            # Data contract (contract.prisma) and generated db client
│   ├── migrations/            # Prisma migrations (baseline, user password, document schema)
│   ├── prisma.config.ts
│   └── .env.example
└── frontend/
    ├── app/
    │   ├── page.tsx                      # Login / register page
    │   ├── (protected)/user-home/        # Document list, create and import
    │   ├── (protected)/doc-editor/       # Editor, save, update, PDF export
    │   ├── auth/authInitializer.ts       # Restores session via refresh token
    │   └── store/authStore.ts            # Zustand auth state
    ├── components/                       # Navbar, Editor, ProtectedRoutes, UI primitives
    └── providers/                        # Theme and route providers
```

## Data Model

Defined in `backend/src/prisma/contract.prisma`:

- **User**: `id`, `email` (unique), `name`, `password` (scrypt hash), `documents`
- **Document**: `id` (UUID), `name`, `content` (Quill Delta stored as JSON), `createdAt`, `updatedAt`, `userId` (cascade delete with the user), `collaborators`

## Getting Started

### Prerequisites

- Node.js (a recent LTS release)
- PostgreSQL 15 or newer
- npm

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env`.

```env
DATABASE_URL="postgresql://user:password@localhost:5432/mydb"
PORT=4000
FRONTEND_URL="http://localhost:3000"

ACCESS_TOKEN_SECRET="<long random string>"
REFRESH_TOKEN_SECRET="<a different long random string>"
ACCESS_TOKEN_EXPIRY="15m"
REFRESH_TOKEN_EXPIRY="7d"
```

Create the database tables by applying the migrations in `backend/migrations/` with the Prisma 8 CLI (see [`backend/prisma-8.md`](backend/prisma-8.md) for the contract and migration workflow). If you change `contract.prisma`, regenerate the contract with:

```bash
npm run contract:emit
```

Start the API:

```bash
npm run dev     # watch mode (tsx)
# or
npm start
```

### 2. Frontend

```bash
cd frontend
npm install
```

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL="http://localhost:4000"
```

Then run:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The backend's `FRONTEND_URL` must match this origin, because CORS is configured with credentials enabled.

## API Reference

Routes marked 🔒 require an `Authorization: Bearer <accessToken>` header.

| Method | Route | Description |
| --- | --- | --- |
| POST | `/register` | Create an account. Expects `Authorization: Basic base64(email:password)`. Returns an access token and sets the refresh cookie |
| POST | `/login` | Log in with Basic auth. Returns an access token and sets the refresh cookie |
| POST | `/auth/refresh` | Issues new tokens from the refresh cookie |
| POST | `/auth/logout` | Clears the refresh cookie |
| GET | `/fetch-docs` 🔒 | List the user's documents (id, name, timestamps) |
| GET | `/fetch-doc-content/:docId` 🔒 | Get one document with its content |
| POST | `/save-doc` 🔒 | Create a document. Body: `{ name, content }` |
| PATCH | `/update-doc` 🔒 | Update a document. Body: `{ id, name, content }` |
| DELETE | `/delete-doc/:docId` 🔒 | Delete a document |
| POST | `/import-doc` 🔒 | Upload a `.docx` (multipart field `file`) and receive converted HTML |
| GET | `/fetch-users` 🔒 | List all registered users except the logged-in user user (id, email) |
| PATCH | `/share-doc` 🔒 | Add or remove collaborators for a document. Body: `{ id, collaborators }` |

## How It Works

1. **Auth flow**: credentials are sent once over Basic auth. The server returns a short-lived access token (kept in memory in a Zustand store) and sets a 7-day httpOnly refresh cookie scoped to `/auth`. On every page load, `AuthInitializer` calls `/auth/refresh` to restore the session, and protected routes wait for that check before rendering.
2. **Documents** are stored as Quill Delta JSON, so what you see in the editor round-trips exactly.
3. **Word import**: the server verifies the ZIP signature, converts the file to HTML with Mammoth, and returns it. The browser converts the HTML to a Quill Delta and saves it through `/save-doc`.
4. **PDF export** runs entirely in the browser using `quill-to-pdf`.
5. **Document Sharing**: each document in the database has a list of user ids that act as collaborators. Collaborators can access and edit documents shared with them but cannot delete them.

## Known Limitations and TODOs

- Login and register error paths are incomplete: the `TODO` comments in `backend/auth/auth.js` mark cases (unknown user, wrong password, duplicate email, malformed header) that currently log instead of returning proper 401/409 responses, and the route handlers in `server.js` do not catch those failures
- The frontend has no automated tests and the backend `test` script is a placeholder
- There is no real-time collaboration or document history

## Scripts

**Backend**: `npm run dev`, `npm start`, `npm run build`, `npm run contract:emit`

**Frontend**: `npm run dev`, `npm run build`, `npm start`, `npm run lint`
