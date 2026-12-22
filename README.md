# ApiLite

ApiLite is a lightweight, browser-based API testing workspace built with React and JavaScript. It lets you send HTTP requests, inspect responses, organize saved requests into collections, review request history, and work with multiple request tabs.

## Requirements

- Node.js 22.12 or newer
- npm

## Run locally

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite.

## Project commands

```bash
npm run dev       # Start the development server
npm run lint      # Run ESLint
npm run test:run  # Run the Vitest suite once
npm run build     # Create the production build in dist/
npm run preview   # Preview the production build locally
npm run check     # Run lint, tests, and production build
```

## Project structure

```text
ApiLite/
|
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── collections/   # Collection and saved-request dialogs
│   │   ├── history/       # Request history interface
│   │   ├── layout/        # Responsive sidebar and application layout
│   │   ├── request/       # Request builder and request tabs
│   │   ├── response/      # API response viewer
│   │   └── ui/            # Reusable JSON editor
│   ├── constants/        # Shared application limits
│   ├── database/         # Dexie schema and IndexedDB migrations
│   ├── repositories/     # IndexedDB data-access functions
│   ├── services/         # HTTP, collections, history, and workspace logic
│   ├── App.jsx           # Main application composition
│   ├── index.css         # Tailwind CSS entry and theme styles
│   └── main.jsx          # React entry point
├── index.html
├── package.json
├── package-lock.json
└── vite.config.js
```

## Architecture

The current release is a frontend-only application:

```text
React components
      ↓
Services (validation and application logic)
      ↓
Repositories (data access)
      ↓
Dexie / IndexedDB (local browser storage)
```

The request service uses the browser Fetch API. Browser CORS and local-network access permissions still apply; ApiLite does not bypass browser security restrictions.

## Features

- GET, POST, PUT, PATCH, and DELETE requests
- Query parameters and custom headers
- JSON request-body editor
- Bearer and Basic authentication
- Response status, timing, body, and headers
- Collections and saved requests
- Collection JSON import and export
- Request history with search and reload
- Multiple request tabs with rename, close, and unsaved-change indicators
- Request-tab restoration between browser sessions
- Light and dark themes
- Responsive layout for phones, tablets, and desktop screens

## Local data and security

- Collections, saved requests, request history, and open request tabs are stored in the browser's IndexedDB database named `ApiLiteDB`.
- Data is local to the browser and website origin. It is not synchronized between devices or users.
- IndexedDB is not an encrypted secret vault. Avoid storing private credentials in ordinary request fields or bodies.
- Authentication credentials are held in component memory and are not persisted in request-tab drafts.
- Common sensitive headers, query parameters, and JSON body properties are filtered or redacted before persistence or export. Automated redaction cannot identify every possible secret.
- Non-JSON or incomplete JSON request bodies are omitted from persisted tab drafts.
- API responses remain in memory for the current session and are not saved with tabs.
- Some APIs may reject browser requests because of CORS policy. The API server must explicitly allow the deployed ApiLite origin.

## Application limits

The following per-browser limits are centralized in `src/constants/limits.js`:

| Item | Limit |
| --- | ---: |
| Collections | 100 |
| Saved requests per collection | 100 |
| Query parameters per request | 50 |
| Headers per request | 50 |

The interface and relevant service layers enforce these limits, including collection imports.

## Tests and release checks

Vitest tests cover HTTP request handling, collection management and transfer, saved requests, and request-tab persistence. Run the complete release check before pushing changes:

```bash
npm run check
```
