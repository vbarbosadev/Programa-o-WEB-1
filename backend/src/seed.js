const pool = require("./db");
const { hashPassword } = require("./auth");

const mockUsers = [
  {
    name: "Ana Costa",
    email: "ana@studyhub.dev",
    password: "study123",
    subjects: [
      {
        name: "Calculo I",
        materials: [
          {
            title: "Limites - aula 03",
            type: "video",
            content: "https://youtube.com/watch?v=studyhub-limites",
            isCompleted: false
          },
          {
            title: "Lista de exercicios de derivadas",
            type: "pdf",
            content: "https://drive.google.com/calculo-derivadas.pdf",
            isCompleted: true
          }
        ]
      },
      {
        name: "Programacao Web",
        materials: [
          {
            title: "Guia de HTML semantico",
            type: "link",
            content: "https://developer.mozilla.org/pt-BR/docs/Web/HTML",
            isCompleted: false
          },
          {
            title: "Anotacoes sobre formularios",
            type: "note",
            content: "Revisar validacao, labels, acessibilidade e feedback visual.",
            isCompleted: false
          }
        ]
      }
    ]
  },
  {
    name: "Bruno Lima",
    email: "bruno@studyhub.dev",
    password: "study123",
    subjects: [
      {
        name: "Banco de Dados",
        materials: [
          {
            title: "Modelo relacional resumido",
            type: "pdf",
            content: "https://example.com/modelo-relacional.pdf",
            isCompleted: true
          },
          {
            title: "Video de normalizacao",
            type: "video",
            content: "https://youtube.com/watch?v=studyhub-normalizacao",
            isCompleted: false
          }
        ]
      },
      {
        name: "Engenharia de Software",
        materials: [
          {
            title: "Mapa mental de requisitos",
            type: "note",
            content: "Separar funcionais, nao funcionais e criterios de aceitacao.",
            isCompleted: false
          }
        ]
      }
    ]
  },
  {
    name: "Clara Souza",
    email: "clara@studyhub.dev",
    password: "study123",
    subjects: [
      {
        name: "Redes de Computadores",
        materials: [
          {
            title: "Resumo da camada de transporte",
            type: "note",
            content: "TCP confiavel, UDP leve, portas e multiplexacao.",
            isCompleted: true
          },
          {
            title: "Slides sobre roteamento",
            type: "pdf",
            content: "https://example.com/roteamento-slides.pdf",
            isCompleted: false
          }
        ]
      },
      {
        name: "Ingles Tecnico",
        materials: [
          {
            title: "Glossario de termos de TI",
            type: "link",
            content: "https://example.com/glossario-ti",
            isCompleted: false
          }
        ]
      }
    ]
  }
];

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
}

async function seedIfEmpty() {
  const { rows } = await pool.query("SELECT COUNT(*)::INTEGER AS count FROM users");
  if (rows[0].count > 0) {
    return;
  }

  for (const user of mockUsers) {
    const passwordHash = await hashPassword(user.password);
    const userResult = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [user.name, user.email, passwordHash]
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
