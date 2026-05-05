const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const config = require("./config");

function createToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      name: user.name,
      email: user.email
    },
    config.jwtSecret,
    { expiresIn: "8h" }
  );
}

function comparePassword(plainPassword, passwordHash) {
  return bcrypt.compare(plainPassword, passwordHash);
}

function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Autenticacao necessaria." });
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.user = {
      id: Number(payload.sub),
      name: payload.name,
      email: payload.email
    };
    return next();
  } catch (error) {
    return res.status(401).json({ message: "Sessao invalida ou expirada." });
  }
}

module.exports = {
  createToken,
  comparePassword,
  hashPassword,
  requireAuth
};
