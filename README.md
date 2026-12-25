# Shortlist

Shortlist helps job seekers keep track of interviews and follow-ups across multiple employers. Save a role, record the next contact date, and update its stage as the hiring process progresses.

![Shortlist dashboard with fictional applications](docs/dashboard.png)

## Run locally

Use Node.js 24 with npm and a running MongoDB 7 server. The default database is mongodb://127.0.0.1:27017/shortlist. For another database, copy .env.example to .env and set MONGODB_URI including the database name. Keep credentials out of Git.

From the folder containing package.json run

~~~sh
npm ci
npm run build
npm start
~~~

Open [Shortlist](http://127.0.0.1:3000). Rebuild after frontend changes and restart after server changes. If startup fails, check MongoDB is running and the URI is accessible.

## Walkthrough

1. Click Add application. Enter a company, role, optional notes and a follow-up date.
2. Select a row to change its stage from Saved to Applied or Interview. Save and reload to see the persisted change.
3. Search by company or role, filter by stage and sort by follow-up date. Undated entries appear last.
4. Record an Offer or mark the application Closed. To remove an entry, open it and confirm Delete.

## Architecture

React 19 renders the dashboard in client/main.jsx. It derives stage counts and filtered lists from one array. Editor.jsx collects form data and calls client/api.js. The dashboard changes only after the server acknowledges the write. Vite bundles the frontend. Express 5 serves the bundle and API from one origin.

server/index.js owns the MongoDB connection and passes the applications collection to server/app.js. Tests can supply an isolated collection through the same interface. The API only writes recognized fields. MongoDB supplies the ObjectId and Node supplies updatedAt. Follow-up dates are calendar strings to avoid timezone shifts. Both layers import the stage list from stages.js.

| Method | Path | Result |
|---|---|---|
| GET | /api/applications | 200, newest updates first |
| POST | /api/applications | 201, created record |
| PUT | /api/applications/:id | 200, updated record |
| DELETE | /api/applications/:id | 204, empty body |

Example POST or PUT body

~~~json
{"company":"Orbit","role":"Developer","stage":"Applied","notes":"Check inbox","followUp":"2027-01-04"}
~~~

Company and role are required and trimmed, with limits of 80 and 100 characters. Notes allow 600 characters. PUT replaces all editable fields. Missing optional fields become empty strings. Invalid input returns 400, missing records 404, oversized requests 413 and storage failures 503. Error bodies have an error field.

## Verification and limits

Run **npm test**. The first run downloads MongoDB 7.0.24 for a disposable database. To use a local binary set MONGOMS_SYSTEM_BINARY to its absolute path. Tests cover CRUD, stored values, malformed IDs, missing records, input validation, malformed JSON and request size. The browser walkthrough also covered reload, search, editing, deletion, filtering and a 375px viewport.

Designed for one local user. No authentication, reminder delivery or pagination. Keep the server bound to localhost. Concurrent edits use last-write-wins.

## AI development experience

Codex assisted with implementation, integration testing and browser checks. Code0 use is pending. The following are proposed activities for the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0). Replace these prompts with actual findings before submission. For each include the suggestion, what you independently checked and the outcome.

1. Ask Code0 to trace a stage change from Editor.jsx to findOneAndUpdate. Inspect the PUT request and verify the stage after reloading.
2. Ask Code0 for a boundary test for the 80-character company limit. Check that 80 succeeds and 81 fails without inserting a record.
3. Ask Code0 to review follow-up sorting in main.jsx. Test two dates and one empty value, then switch back to latest updates.
4. Ask Code0 to review error recovery in Editor.jsx. Stop the API while editing, try saving, then restart it and retry without losing the draft.
