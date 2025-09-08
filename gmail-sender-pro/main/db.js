const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'emails.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS sent_emails (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      to_email TEXT,
      subject TEXT,
      body TEXT,
      sent_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
});

function saveSentEmail({ to, subject, body }) {
  return new Promise((resolve, reject) => {
    db.run(
      `INSERT INTO sent_emails (to_email, subject, body) VALUES (?, ?, ?)`,
      [to, subject, body],
      function (err) {
        if (err) reject(err);
        else resolve({ id: this.lastID });
      }
    );
  });
}

module.exports = { saveSentEmail };