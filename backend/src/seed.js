const pool = require("./db");
const seedUsers = require("./seed-data");

async function createSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(160) NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS subjects (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name VARCHAR(120) NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS materials (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
      title VARCHAR(180) NOT NULL,
      type VARCHAR(20) NOT NULL CHECK (type IN ('video', 'pdf', 'link', 'note')),
      content TEXT NOT NULL,
      is_completed BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_google_connections (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      access_token TEXT NOT NULL,
      refresh_token TEXT,
      token_expiry TIMESTAMP,
      scope TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);
}

async function seedIfEmpty() {
  const { rows } = await pool.query("SELECT COUNT(*)::INTEGER AS count FROM users");
  if (rows[0].count > 0) {
    return;
  }

  for (const user of seedUsers) {
    const userResult = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [user.name, user.email, user.passwordHash]
    );

    const userId = userResult.rows[0].id;

    for (const subject of user.subjects) {
      const subjectResult = await pool.query(
        `INSERT INTO subjects (user_id, name)
         VALUES ($1, $2)
         RETURNING id`,
        [userId, subject.name]
      );

      const subjectId = subjectResult.rows[0].id;

      for (const material of subject.materials) {
        await pool.query(
          `INSERT INTO materials (user_id, subject_id, title, type, content, is_completed)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            userId,
            subjectId,
            material.title,
            material.type,
            material.content,
            material.isCompleted
          ]
        );
      }
    }
  }
}

async function initializeDatabase() {
  await createSchema();
  await seedIfEmpty();
}

module.exports = initializeDatabase;
