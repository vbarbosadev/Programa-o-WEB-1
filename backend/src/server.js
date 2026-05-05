const express = require("express");
const path = require("path");
const cors = require("cors");
const pool = require("./db");
const config = require("./config");
const initializeDatabase = require("./seed");
const { createToken, comparePassword, hashPassword, requireAuth } = require("./auth");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(config.frontendDir));

function normalizeMaterial(row) {
  return {
    id: row.id,
    title: row.title,
    subjectId: row.subject_id,
    subjectName: row.subject_name,
    type: row.type,
    content: row.content,
    isCompleted: row.is_completed
  };
}

function isValidMaterialType(type) {
  return ["video", "pdf", "link", "note"].includes(type);
}

function getTrimmedText(value) {
  return typeof value === "string" ? value.trim() : "";
}

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.post("/api/auth/register", async (req, res) => {
  const name = getTrimmedText(req.body.name);
  const email = getTrimmedText(req.body.email).toLowerCase();
  const password = typeof req.body.password === "string" ? req.body.password : "";

  if (!name || !email || !password) {
    return res.status(400).json({ message: "Preencha nome, e-mail e senha." });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: "A senha deve ter ao menos 6 caracteres." });
  }

  try {
    const existingUser = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
    if (existingUser.rows.length > 0) {
      return res.status(409).json({ message: "Este e-mail ja esta cadastrado." });
    }

    const passwordHash = await hashPassword(password);
    await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)`,
      [name, email, passwordHash]
    );

    return res.status(201).json({ message: "Cadastro realizado com sucesso." });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Nao foi possivel concluir o cadastro." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const email = getTrimmedText(req.body.email).toLowerCase();
  const password = typeof req.body.password === "string" ? req.body.password : "";

  if (!email || !password) {
    return res.status(400).json({ message: "Informe e-mail e senha." });
  }

  try {
    const result = await pool.query(
      `SELECT id, name, email, password_hash
       FROM users
       WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ message: "Credenciais invalidas." });
    }

    const user = result.rows[0];
    const passwordMatches = await comparePassword(password, user.password_hash);

    if (!passwordMatches) {
      return res.status(401).json({ message: "Credenciais invalidas." });
    }

    const token = createToken(user);

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Nao foi possivel fazer login." });
  }
});

app.post("/api/auth/logout", (req, res) => {
  return res.json({ message: "Logout realizado com sucesso." });
});

app.get("/api/me", requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, name, email FROM users WHERE id = $1",
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Usuario nao encontrado." });
    }

    return res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Nao foi possivel carregar o usuario." });
  }
});

app.get("/api/subjects", requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name
       FROM subjects
       WHERE user_id = $1
       ORDER BY name ASC`,
      [req.user.id]
    );

    return res.json(result.rows);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Nao foi possivel carregar as disciplinas." });
  }
});

app.post("/api/subjects", requireAuth, async (req, res) => {
  const name = getTrimmedText(req.body.name);

  if (!name) {
    return res.status(400).json({ message: "Informe o nome da disciplina." });
  }

  try {
    const result = await pool.query(
      `INSERT INTO subjects (user_id, name)
       VALUES ($1, $2)
       RETURNING id, name`,
      [req.user.id, name]
    );

    return res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Nao foi possivel cadastrar a disciplina." });
  }
});

app.delete("/api/subjects/:id", requireAuth, async (req, res) => {
  const subjectId = Number(req.params.id);

  if (!Number.isInteger(subjectId)) {
    return res.status(400).json({ message: "Disciplina invalida." });
  }

  try {
    const result = await pool.query(
      "DELETE FROM subjects WHERE id = $1 AND user_id = $2 RETURNING id",
      [subjectId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Disciplina nao encontrada." });
    }

    return res.status(204).send();
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Nao foi possivel remover a disciplina." });
  }
});

app.get("/api/materials", requireAuth, async (req, res) => {
  const search = (req.query.search || "").trim();
  const type = (req.query.type || "").trim();

  if (type && !isValidMaterialType(type)) {
    return res.status(400).json({ message: "Tipo de material invalido." });
  }

  try {
    const values = [req.user.id];
    let where = "WHERE m.user_id = $1";

    if (type) {
      values.push(type);
      where += ` AND m.type = $${values.length}`;
    }

    if (search) {
      values.push(`%${search.toLowerCase()}%`);
      where += ` AND LOWER(m.title) LIKE $${values.length}`;
    }

    const result = await pool.query(
      `SELECT m.id, m.title, m.subject_id, s.name AS subject_name, m.type, m.content, m.is_completed
       FROM materials m
       INNER JOIN subjects s ON s.id = m.subject_id
       ${where}
       ORDER BY m.is_completed ASC, m.created_at DESC`,
      values
    );

    return res.json(result.rows.map(normalizeMaterial));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Nao foi possivel carregar os materiais." });
  }
});

app.post("/api/materials", requireAuth, async (req, res) => {
  const title = getTrimmedText(req.body.title);
  const subjectId = Number(req.body.subjectId);
  const type = getTrimmedText(req.body.type);
  const content = getTrimmedText(req.body.content);

  if (!title || !subjectId || !type || !content) {
    return res.status(400).json({ message: "Preencha todos os campos do material." });
  }

  if (!isValidMaterialType(type)) {
    return res.status(400).json({ message: "Tipo de material invalido." });
  }

  try {
    const subjectResult = await pool.query(
      "SELECT id, name FROM subjects WHERE id = $1 AND user_id = $2",
      [subjectId, req.user.id]
    );

    if (subjectResult.rows.length === 0) {
      return res.status(404).json({ message: "Disciplina nao encontrada." });
    }

    const insertResult = await pool.query(
      `INSERT INTO materials (user_id, subject_id, title, type, content, is_completed)
       VALUES ($1, $2, $3, $4, $5, FALSE)
       RETURNING id, title, subject_id, type, content, is_completed`,
      [req.user.id, subjectId, title, type, content]
    );

    const insertedMaterial = insertResult.rows[0];
    return res.status(201).json(
      normalizeMaterial({
        ...insertedMaterial,
        subject_name: subjectResult.rows[0].name
      })
    );
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Nao foi possivel adicionar o material." });
  }
});

app.patch("/api/materials/:id/complete", requireAuth, async (req, res) => {
  const materialId = Number(req.params.id);
  const { isCompleted } = req.body;

  if (!Number.isInteger(materialId)) {
    return res.status(400).json({ message: "Material invalido." });
  }

  try {
    const result = await pool.query(
      `UPDATE materials
       SET is_completed = $1
       WHERE id = $2 AND user_id = $3
       RETURNING id, title, subject_id, type, content, is_completed`,
      [Boolean(isCompleted), materialId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Material nao encontrado." });
    }

    const subjectResult = await pool.query(
      `SELECT name
       FROM subjects
       WHERE id = $1 AND user_id = $2`,
      [result.rows[0].subject_id, req.user.id]
    );

    return res.json(
      normalizeMaterial({
        ...result.rows[0],
        subject_name: subjectResult.rows[0].name
      })
    );
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Nao foi possivel atualizar o material." });
  }
});

app.patch("/api/materials/:id", requireAuth, async (req, res) => {
  const materialId = Number(req.params.id);
  const title = getTrimmedText(req.body.title);
  const subjectId = Number(req.body.subjectId);
  const type = getTrimmedText(req.body.type);
  const content = getTrimmedText(req.body.content);

  if (!Number.isInteger(materialId)) {
    return res.status(400).json({ message: "Material invalido." });
  }

  if (!title || !subjectId || !type || !content) {
    return res.status(400).json({ message: "Preencha todos os campos do material." });
  }

  if (!isValidMaterialType(type)) {
    return res.status(400).json({ message: "Tipo de material invalido." });
  }

  try {
    const subjectResult = await pool.query(
      "SELECT id, name FROM subjects WHERE id = $1 AND user_id = $2",
      [subjectId, req.user.id]
    );

    if (subjectResult.rows.length === 0) {
      return res.status(404).json({ message: "Disciplina nao encontrada." });
    }

    const result = await pool.query(
      `UPDATE materials
       SET subject_id = $1, title = $2, type = $3, content = $4
       WHERE id = $5 AND user_id = $6
       RETURNING id, title, subject_id, type, content, is_completed`,
      [subjectId, title, type, content, materialId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Material nao encontrado." });
    }

    return res.json(
      normalizeMaterial({
        ...result.rows[0],
        subject_name: subjectResult.rows[0].name
      })
    );
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Nao foi possivel editar o material." });
  }
});

app.delete("/api/materials/:id", requireAuth, async (req, res) => {
  const materialId = Number(req.params.id);

  if (!Number.isInteger(materialId)) {
    return res.status(400).json({ message: "Material invalido." });
  }

  try {
    const result = await pool.query(
      "DELETE FROM materials WHERE id = $1 AND user_id = $2 RETURNING id",
      [materialId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Material nao encontrado." });
    }

    return res.status(204).send();
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Nao foi possivel remover o material." });
  }
});

app.get("/", (req, res) => {
  res.sendFile(path.join(config.frontendDir, "index.html"));
});

app.get("/login", (req, res) => {
  res.sendFile(path.join(config.frontendDir, "login.html"));
});

app.get("/cadastro", (req, res) => {
  res.sendFile(path.join(config.frontendDir, "cadastro.html"));
});

app.get("/dashboard", (req, res) => {
  res.sendFile(path.join(config.frontendDir, "dashboard.html"));
});

app.use((req, res) => {
  res.status(404).json({ message: "Rota nao encontrada." });
});

async function start() {
  try {
    await initializeDatabase();
    app.listen(config.port, () => {
      console.log(`StudyHub rodando em http://localhost:${config.port}`);
    });
  } catch (error) {
    console.error("Falha ao iniciar a aplicacao:", error);
    process.exit(1);
  }
}

start();
