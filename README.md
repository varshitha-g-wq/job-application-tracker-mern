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

I used [Code0 in VS Code](https://marketplace.visualstudio.com/items?itemName=frigga.code0) for five reviews of the Shortlist source. Codex assisted with implementation, testing and documentation. The checks below were run separately from the Code0 reviews. Suggested changes are marked as follow-up work.

### 1. Tracing a stage change

Code0 traced a save from `client/Editor.jsx` through `client/api.js` to the PUT handler in `server/app.js`. In the browser check, an application moved from Interview to Offer and received a note. Reopening it after a reload showed the saved note. This confirmed the edit survived beyond React's in-memory state.

### 2. Reviewing API validation and errors

Code0 identified a limitation in the error handler. The API tests confirmed that malformed JSON returns 400 and oversized bodies return 413. Reading the fallback branch showed that it labels any other unhandled error as a storage outage. A future change should distinguish unexpected errors (500) from temporary storage failures (503).

### 3. Checking MongoDB persistence

Code0 mapped the four routes to the native MongoDB driver and suggested pagination and a compound sort index. The integration test queried the collection directly after a PUT and found the new Offer stage. After deletion the collection was empty. The current single-user tracker keeps the simple list query. Indexing can be evaluated with a larger dataset.

### 4. Testing boundary values

Code0 suggested checking exact field limits and failed updates. A separate one-off check created a record with an 80-character company, 100-character role and 600-character note. Increasing each field by one character in separate PUT requests returned 400 each time. A fresh GET matched the original record, including its timestamp. A valid PUT omitting notes and follow-up cleared both values. These checks supplement the four committed tests in `test/api.test.js`.

### 5. Reviewing React state

Code0 suggested separating loading and error state and using a functional state update in `client/main.jsx`. The browser walkthrough checked search, editing, deletion and stage filtering at a 375px viewport. These sequential actions passed. The review also identified a possible stale list if a refresh overlaps a save. That scenario remains untested, and the refactor remains open.
