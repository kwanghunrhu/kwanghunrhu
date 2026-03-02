import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import Database from 'better-sqlite3';

const app = express();
const PORT = 3000;
const db = new Database('database.sqlite');

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    title TEXT,
    category TEXT,
    description TEXT,
    imageUrl TEXT,
    date TEXT
  );
  CREATE TABLE IF NOT EXISTS theme (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    primaryColor TEXT,
    fontFamily TEXT,
    siteTitle TEXT,
    logoUrl TEXT
  );
`);

app.use(express.json());

// API Routes
app.get('/api/projects', (req, res) => {
  const projects = db.prepare('SELECT * FROM projects ORDER BY date DESC').all();
  res.json(projects);
});

app.post('/api/projects', (req, res) => {
  const { id, title, category, description, imageUrl, date } = req.body;
  db.prepare('INSERT INTO projects (id, title, category, description, imageUrl, date) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, title, category, description, imageUrl, date);
  res.json({ success: true });
});

app.put('/api/projects/:id', (req, res) => {
  const { title, category, description, imageUrl, date } = req.body;
  db.prepare('UPDATE projects SET title = ?, category = ?, description = ?, imageUrl = ?, date = ? WHERE id = ?')
    .run(title, category, description, imageUrl, date, req.params.id);
  res.json({ success: true });
});

app.delete('/api/projects/:id', (req, res) => {
  db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

app.get('/api/theme', (req, res) => {
  const theme = db.prepare('SELECT * FROM theme WHERE id = 1').get();
  res.json(theme || null);
});

app.post('/api/theme', (req, res) => {
  const { primaryColor, fontFamily, siteTitle, logoUrl } = req.body;
  const exists = db.prepare('SELECT id FROM theme WHERE id = 1').get();
  if (exists) {
    db.prepare('UPDATE theme SET primaryColor = ?, fontFamily = ?, siteTitle = ?, logoUrl = ? WHERE id = 1')
      .run(primaryColor, fontFamily, siteTitle, logoUrl);
  } else {
    db.prepare('INSERT INTO theme (id, primaryColor, fontFamily, siteTitle, logoUrl) VALUES (1, ?, ?, ?, ?)')
      .run(primaryColor, fontFamily, siteTitle, logoUrl);
  }
  res.json({ success: true });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
