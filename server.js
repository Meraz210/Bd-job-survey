const express = require("express");
const cors = require("cors");
const path = require("path");
const Database = require("better-sqlite3");

const app = express();
app.use(cors());
app.use(express.json());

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
  comments TEXT
)
`);

// ========== API ROUTES ==========

// Get all data
app.get("/api/responses", (req, res) => {
  const rows = db.prepare("SELECT * FROM responses").all();
  res.json(rows);
});

// Save new response
app.post("/api/responses", (req, res) => {
  const r = req.body;
  const stmt = db.prepare(`
    INSERT INTO responses VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `);

  stmt.run(
    r.id,
    r.timestamp,
    r.name,
    r.phone,
    r.age,
    r.gender,
    r.education,
    r.current_status,
    r.sector,
    r.skills,
    r.experience,
    r.salary,
    r.location,
    r.channels,
    r.comments
  );

  res.json({ success: true });
});

// Delete data
app.delete("/api/responses/:id", (req, res) => {
  const stmt = db.prepare("DELETE FROM responses WHERE id = ?");
  stmt.run(req.params.id);
  res.json({ success: true });
});

// Serve frontend
app.use(express.static(path.join(__dirname, "frontend")));

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "frontend", "index.html"));
});

// Start server
const PORT = 4000;
app.listen(PORT, () => {
  console.log("Server running on http://localhost:" + PORT);
});