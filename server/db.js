import pg from "pg";

const { Pool } = pg;

const defaultSubjects = [
  { name: "Strafrecht", progress: 35 },
  { name: "Verkehrsrecht", progress: 70 },
  { name: "Einsatzlehre", progress: 20 },
  { name: "Kriminalistik", progress: 45 }
];

const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ||
    "postgresql://sabsi:sabsi@db:5432/sabsi_meter"
});

async function seedIfEmpty() {
  const { rows } = await pool.query("SELECT COUNT(*)::int AS count FROM subjects");

  if (rows[0].count > 0) {
    return;
  }

  for (const subject of defaultSubjects) {
    await pool.query(
      "INSERT INTO subjects (name, progress) VALUES ($1, $2)",
      [subject.name, subject.progress]
    );
  }
}

export async function initDb() {
  let retries = 15;

  while (retries > 0) {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS subjects (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL UNIQUE,
          progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      await seedIfEmpty();
      return;
    } catch (error) {
      retries -= 1;

      if (retries === 0) {
        throw error;
      }

      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
}

export async function listSubjects() {
  const { rows } = await pool.query(
    "SELECT id, name, progress FROM subjects ORDER BY created_at ASC, id ASC"
  );
  return rows;
}

export async function createSubject(name, progress) {
  const { rows } = await pool.query(
    "INSERT INTO subjects (name, progress) VALUES ($1, $2) RETURNING id, name, progress",
    [name, progress]
  );
  return rows[0];
}

export async function updateSubjectProgress(id, progress) {
  const { rows } = await pool.query(
    "UPDATE subjects SET progress = $2 WHERE id = $1 RETURNING id, name, progress",
    [id, progress]
  );
  return rows[0] || null;
}

export async function deleteSubject(id) {
  const { rows } = await pool.query(
    "DELETE FROM subjects WHERE id = $1 RETURNING id, name, progress",
    [id]
  );
  return rows[0] || null;
}
