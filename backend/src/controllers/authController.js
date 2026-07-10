const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const db = require("../database/db");
const { getJwtSecret } = require("../middlewares/authMiddleware");

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    created_at: user.created_at,
  };
}

function createToken(user) {
  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      email: user.email,
    },
    getJwtSecret(),
    { expiresIn: "7d" },
  );
}

async function register(request, response) {
  const { name, email, password } = request.body;

  if (!name || typeof name !== "string" || name.trim() === "") {
    return response.status(400).json({
      success: false,
      message: "Informe o nome.",
    });
  }

  if (!email || typeof email !== "string" || !isValidEmail(email.trim())) {
    return response.status(400).json({
      success: false,
      message: "Informe um e-mail válido.",
    });
  }

  if (!password || typeof password !== "string" || password.length < 6) {
    return response.status(400).json({
      success: false,
      message: "A senha deve ter pelo menos 6 caracteres.",
    });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const result = await db.query(
      `INSERT INTO users (name, email, password_hash)
      VALUES ($1, $2, $3)
      RETURNING id, name, email, created_at`,
      [name.trim(), email.trim().toLowerCase(), passwordHash],
    );
    const user = result.rows[0];

    return response.status(201).json({
      success: true,
      token: createToken(user),
      user: sanitizeUser(user),
    });
  } catch (error) {
    if (error.code === "23505") {
      return response.status(409).json({
        success: false,
        message: "Já existe uma conta com este e-mail.",
      });
    }

    console.error("Erro ao registrar usuário:", error);

    return response.status(500).json({
      success: false,
      message: "Falha ao criar conta.",
    });
  }
}

async function login(request, response) {
  const { email, password } = request.body;

  if (!email || typeof email !== "string" || !isValidEmail(email.trim())) {
    return response.status(400).json({
      success: false,
      message: "Informe um e-mail válido.",
    });
  }

  if (!password || typeof password !== "string") {
    return response.status(400).json({
      success: false,
      message: "Informe a senha.",
    });
  }

  try {
    const result = await db.query(
      "SELECT id, name, email, password_hash, created_at FROM users WHERE email = $1",
      [email.trim().toLowerCase()],
    );

    if (result.rows.length === 0) {
      return response.status(401).json({
        success: false,
        message: "E-mail ou senha inválidos.",
      });
    }

    const user = result.rows[0];
    const passwordMatches = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatches) {
      return response.status(401).json({
        success: false,
        message: "E-mail ou senha inválidos.",
      });
    }

    return response.status(200).json({
      success: true,
      token: createToken(user),
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error("Erro ao fazer login:", error);

    return response.status(500).json({
      success: false,
      message: "Falha ao entrar.",
    });
  }
}

async function me(request, response) {
  try {
    const result = await db.query(
      "SELECT id, name, email, created_at FROM users WHERE id = $1",
      [request.user.id],
    );

    if (result.rows.length === 0) {
      return response.status(404).json({
        success: false,
        message: "Usuário não encontrado.",
      });
    }

    return response.status(200).json({
      success: true,
      user: sanitizeUser(result.rows[0]),
    });
  } catch (error) {
    console.error("Erro ao buscar usuário autenticado:", error);

    return response.status(500).json({
      success: false,
      message: "Falha ao buscar usuário.",
    });
  }
}

module.exports = {
  register,
  login,
  me,
};
