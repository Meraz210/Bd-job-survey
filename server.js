const express = require("express");
const cors = require("cors");
const path = require("path");
const express = require("express");
const cors = require("cors");
const path = require("path");
const Database = require("better-sqlite3");
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 4000;

// Basic middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '100kb' }));

// Simple rate limiter for APIs
const apiLimiter = rateLimit({ windowMs: 60 * 1000, max: 200 });
app.use('/api/', apiLimiter);

// ========= CREATE DATABASE =========
const db = new Database("survey.db");

// Create table if not exists
db.exec(`
CREATE TABLE IF NOT EXISTS responses (
  id TEXT PRIMARY KEY,
  timestamp TEXT,
  name TEXT,
  phone TEXT,
  age INTEGER,
  gender TEXT,
  education TEXT,
  current_status TEXT,
  sector TEXT,
  skills TEXT,
  experience INTEGER,
  salary INTEGER,
  location TEXT,
  channels TEXT,
  comments TEXT,
  consent INTEGER
)
`);

// Helper: simple validation for incoming response
function validateResponse(payload) {
  const errors = [];
  if (!payload) {
    errors.push('Missing payload');
    return errors;
  }
  if (!payload.name || String(payload.name).trim().length < 2) errors.push('Name is required');
  if (!payload.phone || String(payload.phone).trim().length < 6) errors.push('Phone is required');
  if (payload.age !== undefined && payload.age !== null) {
    const a = Number(payload.age);
    if (Number.isNaN(a) || a < 0 || a > 120) errors.push('Age must be a number between 0 and 120');
  }
  if (!payload.consent) errors.push('Consent is required');
  return errors;
}

// ========== API ROUTES ==========

// Get all data
app.get('/api/responses', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM responses ORDER BY timestamp DESC').all();
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to read responses' });
  }
});

// Save new response
app.post('/api/responses', (req, res) => {
  try {
    const payload = req.body;
    const errors = validateResponse(payload);
    if (errors.length) return res.status(400).json({ errors });

    const id = payload.id || (Math.random().toString(36).slice(2, 9));
    const timestamp = payload.timestamp || new Date().toISOString();

    const stmt = db.prepare(`
      INSERT INTO responses (
        id, timestamp, name, phone, age, gender, education,
        current_status, sector, skills, experience, salary, location, channels, comments, consent
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `);

    stmt.run(
      id,
      timestamp,
      String(payload.name || '').trim(),
      String(payload.phone || '').trim(),
      payload.age ? Number(payload.age) : null,
      payload.gender || null,
      payload.education || null,
      payload.current_status || null,
      payload.sector || null,
      payload.skills || null,
      payload.experience ? Number(payload.experience) : null,
      payload.salary ? Number(payload.salary) : null,
      payload.location || null,
      payload.channels || null,
      payload.comments || null,
      payload.consent ? 1 : 0
    );

    res.json({ success: true, id, timestamp });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to save response' });
  }
});

// Delete data (protected by optional API key)
app.delete('/api/responses/:id', (req, res) => {
  try {
    const ADMIN_KEY = process.env.ADMIN_API_KEY;
    if (ADMIN_KEY) {
      const provided = req.get('x-api-key') || '';
      if (provided !== ADMIN_KEY) return res.status(401).json({ error: 'Unauthorized' });
    }

    const stmt = db.prepare('DELETE FROM responses WHERE id = ?');
    const info = stmt.run(req.params.id);
    res.json({ success: true, changes: info.changes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete response' });
  }
});

// Serve frontend static files
app.use(express.static(path.join(__dirname, 'frontend')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

// Update existing response (PATCH)
app.patch('/api/responses/:id', (req, res) => {
  try {
    const id = req.params.id;
    const payload = req.body || {};
    // small validation
    if (payload.age !== undefined && payload.age !== null) {
      const a = Number(payload.age);
      if (Number.isNaN(a) || a < 0 || a > 120) return res.status(400).json({ error: 'Invalid age' });
    }

    // Build update dynamically for allowed fields
    const allowed = ['name','phone','age','gender','education','current_status','sector','skills','experience','salary','location','channels','comments','consent'];
    const keys = Object.keys(payload).filter(k=> allowed.includes(k));
    if (!keys.length) return res.status(400).json({ error: 'No updatable fields provided' });

    const setSQL = keys.map(k => `${k} = ?`).join(', ');
    const values = keys.map(k => (k === 'consent' ? (payload[k] ? 1 : 0) : payload[k]));
    values.push(id);

    const stmt = db.prepare(`UPDATE responses SET ${setSQL} WHERE id = ?`);
    const info = stmt.run(...values);
    res.json({ success: true, changes: info.changes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update response' });
  }
});