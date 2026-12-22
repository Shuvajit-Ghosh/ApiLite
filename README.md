# ApiLite

ApiLite is a lightweight, browser-based API testing tool. It lets you build HTTP
requests, inspect responses, save requests in collections, review request history,
and keep multiple request tabs open between sessions.

## Requirements

- Node.js 22.12 or newer
- npm

## Run the frontend

From the project root:

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite.

## Available commands

```bash
npm run dev       # Start the development server
npm run lint      # Run ESLint
npm run test:run  # Run the test suite once
npm run build     # Create the production build in dist/
npm run preview   # Preview the production build
```

## Project structure

```text
ApiLite/
├── public/                  # Static assets
├── src/
│   ├── components/
│   │   ├── collections/     # Collection and saved-request dialogs
│   │   ├── history/         # Request history UI
│   │   ├── layout/          # Sidebar and application layout
│   │   ├── request/         # Request builder and request tabs
│   │   ├── response/        # Response viewer
│   │   └── ui/              # Reusable UI components, including JSON editor
│   ├── database/            # Dexie / IndexedDB schema and migrations
│   ├── repositories/        # IndexedDB data-access functions
│   ├── services/            # Request, collection, history, and workspace logic
│   ├── App.jsx              # Main application composition
│   ├── index.css            # Tailwind CSS entry point
│   └── main.jsx             # React entry point
├── index.html
├── package.json
└── vite.config.js
```

## Architecture

The current application is frontend-only:

```text
React components
      ↓
Services (validation and application logic)
      ↓
Repositories (data access)
      ↓
Dexie / IndexedDB (local browser storage)
```

The request service uses the browser Fetch API. Browser CORS restrictions still
apply; this application does not bypass them.

## Tests

The test suite covers collection transfer, request-tab workspace persistence,
input validation, and rollback behavior. Repository unit tests use an isolated
in-memory adapter; the application itself uses Dexie transactions backed by the
browser's IndexedDB.

## Local data and security

- Collections, saved requests, request history, and open request tabs are stored
  in the browser's IndexedDB database named `ApiLiteDB`.
- Open request tabs are autosaved after a short pause. The selected tab and tab
  order are restored when the app opens again.
- Authentication secrets (Bearer tokens and Basic Auth username/password) are
  kept in component memory and are not persisted in tab drafts.
- Common sensitive headers, query parameters, and JSON body properties are
  filtered or redacted before persistence or export.
- Non-JSON or incomplete JSON request bodies are omitted from saved tab drafts.
- API responses are kept in memory for the current session, not persisted with
  request tabs.
- IndexedDB is browser-local storage, not an encrypted secret vault. Avoid
  entering production credentials in values that are intentionally saved.
