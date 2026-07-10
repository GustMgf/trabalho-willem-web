const jwt = require("jsonwebtoken");

function getJwtSecret() {
  return process.env.JWT_SECRET || "monitorflow-dev-secret";
}

function authenticate(request, response, next) {
  const authHeader = request.headers.authorization || "";
  const [scheme, token] = authHeader.split(" ");

  if (scheme !== "Bearer" || !token) {
    return response.status(401).json({
      success: false,
      message: "Token de autenticação não informado.",
    });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());

    request.user = {
      id: payload.id,
      name: payload.name,
      email: payload.email,
    };

    return next();
  } catch (error) {
    return response.status(401).json({
      success: false,
      message: "Sessão inválida ou expirada.",
    });
  }
}

module.exports = {
  authenticate,
  getJwtSecret,
};
