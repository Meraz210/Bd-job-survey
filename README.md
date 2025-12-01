# Bangladesh Job Survey

This repository contains a simple full-stack Job Survey app for Bangladesh.

Structure
- `server.js` — Node + Express backend that serves `frontend/` and provides API endpoints
- `survey.db` — (created at runtime) SQLite DB used by `better-sqlite3`
- `frontend/` — static frontend (HTML, Tailwind via CDN, JS)
  - `index.html` — main UI
  - `app.js` — client logic (submit, edit, delete, search, export)
  - `style.css` — minor CSS complements to Tailwind
- `package.json` — scripts and dependencies

Features
- Responsive, accessible form to collect: name, phone, age, gender, education, employment status, sector, skills, experience, expected salary, preferred district, channels, comments, consent
- View responses in a table with search/filter
- Edit and delete entries (delete is protected optionally by `ADMIN_API_KEY` env variable)
- Export CSV / JSON of all responses
- Backend stores data in SQLite (`survey.db`) using `better-sqlite3` prepared statements and basic input validation

Quick start (Windows PowerShell)

1. Install dependencies

```powershell
npm install
```

2. Run locally

```powershell
npm start
# or for development with auto-reload (if you have nodemon):
npm run dev
```

Open http://localhost:4000 in your browser.

Environment
- `PORT` — optional, default `4000`
- `ADMIN_API_KEY` — optional. If set (string), DELETE requests require the header `x-api-key: <ADMIN_API_KEY>` to succeed.

API Endpoints
- `GET /api/responses` — returns JSON array of responses
- `POST /api/responses` — accept JSON payload of a response (validated). Example body:
```json
{
  "id": "id_xyz",
  "timestamp": "2025-12-02T12:00:00Z",
  "name": "Name",
  "phone": "01XXXXXXXXX",
  "age": 28,
  "gender": "Male",
  "education": "Bachelor",
  "current_status": "Employed",
  "sector": "IT",
  "skills": "JavaScript,Node",
  "experience": 3,
  "salary": 35000,
  "location": "Dhaka",
  "channels": "Facebook",
  "comments": "-",
  "consent": true
}
```
- `DELETE /api/responses/:id` — deletes row by `id`. If `ADMIN_API_KEY` is set on the server, provide header `x-api-key`.

Testing the API
- Using PowerShell `Invoke-RestMethod`:
```powershell
# GET
Invoke-RestMethod http://localhost:4000/api/responses

# POST
$body = @{
  id = "id_123"; timestamp = (Get-Date).ToUniversalTime().ToString("o"); name = 'Test'; phone = '01712345678'; consent = $true
} | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://localhost:4000/api/responses -Body $body -ContentType 'application/json'

# DELETE
Invoke-RestMethod -Method Delete -Uri http://localhost:4000/api/responses/id_123 -Headers @{ 'x-api-key' = 'yourkey' }
```

Viewing SQLite DB in VS Code
1. Install the `SQLite` extension (e.g., "SQLite Viewer" or "SQLite" by alexcvzz).
2. Open `survey.db` from the workspace root. You can view tables, run simple queries, and export results.

Deployment suggestions
- Backend: Deploy `server.js` to Railway, Render, or Heroku. They support Node apps and will persist the SQLite DB if you use a disk-backed service or attach an external DB. For production, consider migrating to Postgres (Railway offers Postgres) if you need persistence across container restarts.
- Frontend: You can serve the `frontend/` statically from the backend (already implemented) or deploy the static `frontend/` to GitHub Pages or Netlify — if you do that, update `apiBase` in `frontend/app.js` to point to deployed backend URL.

Switching to Google Sheets (optional)
If you'd rather store responses in Google Sheets, create a Google Apps Script web app to accept POSTs and append rows to a sheet.

High-level steps:
1. Create a Google Sheet and open Extensions → Apps Script.
2. Add code like:
```javascript
function doPost(e){
  var ss = SpreadsheetApp.openById('SPREADSHEET_ID');
  var sheet = ss.getSheetByName('Responses');
  var payload = JSON.parse(e.postData.contents);
  sheet.appendRow([new Date(), payload.name, payload.phone, payload.location, JSON.stringify(payload)]);
  return ContentService.createTextOutput(JSON.stringify({success:true})).setMimeType(ContentService.MimeType.JSON);
}
```
3. Deploy the script as a Web App (set access to Anyone, even anonymous if you want public writes).
4. In `frontend/app.js`, change `apiBase` to point to the Apps Script URL and adjust POST payload to match the script's expectation.

Notes & next steps
- For production, add server-side authentication and rate limiting.
- Consider adding an update (PATCH) endpoint to avoid delete+insert for edits.
- Add tests and a CI pipeline (GitHub Actions) to lint and test the API.

If you'd like, I can:
- Add a `PATCH /api/responses/:id` endpoint and update the frontend to use it.
- Add ESLint + Prettier and a basic GitHub Actions workflow.
- Prepare a Dockerfile for containerized deployment.

---

If you want me to implement any of the follow-ups (PATCH endpoint, CI, Dockerfile), tell me which and I'll add it next.
