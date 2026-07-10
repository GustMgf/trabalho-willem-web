const db = require("../database/db");

function parseRecipientId(id) {
  const recipientId = Number(id);

  if (!Number.isInteger(recipientId) || recipientId < 1) {
    return null;
  }

  return recipientId;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validateRecipientData(data) {
  const { name, email, isActive } = data;

  if (!name || typeof name !== "string" || name.trim() === "") {
    return "O campo name e obrigatorio.";
  }

  if (!email || typeof email !== "string" || !isValidEmail(email.trim())) {
    return "O campo email e obrigatorio e deve ter formato valido.";
  }

  if (isActive !== undefined && typeof isActive !== "boolean") {
    return "O campo isActive deve ser booleano.";
  }

  return null;
}

async function listRecipients(request, response) {
  try {
    const result = await db.query(
      `SELECT
        id,
        name,
        email,
        is_active,
        created_at
      FROM alert_recipients
      WHERE user_id = $1
      ORDER BY name ASC`,
      [request.user.id],
    );

    return response.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Erro ao listar destinatarios:", error);

    return response.status(500).json({
      success: false,
      message: "Falha ao listar destinatarios.",
    });
  }
}

async function createRecipient(request, response) {
  const validationError = validateRecipientData(request.body);

  if (validationError) {
    return response.status(400).json({
      success: false,
      message: validationError,
    });
  }

  const { name, email, isActive } = request.body;

  try {
    const result = await db.query(
      `INSERT INTO alert_recipients (
        name,
        email,
        user_id,
        is_active
      )
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, email, is_active, created_at`,
      [
        name.trim(),
        email.trim().toLowerCase(),
        request.user.id,
        isActive ?? true,
      ],
    );

    return response.status(201).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return response.status(409).json({
        success: false,
        message: "Ja existe um destinatario cadastrado com este e-mail.",
      });
    }

    console.error("Erro ao criar destinatario:", error);

    return response.status(500).json({
      success: false,
      message: "Falha ao criar destinatario.",
    });
  }
}

async function updateRecipient(request, response) {
  const recipientId = parseRecipientId(request.params.id);

  if (!recipientId) {
    return response.status(400).json({
      success: false,
      message: "Id do destinatario invalido.",
    });
  }

  const validationError = validateRecipientData(request.body);

  if (validationError) {
    return response.status(400).json({
      success: false,
      message: validationError,
    });
  }

  const { name, email, isActive } = request.body;

  try {
    const result = await db.query(
      `UPDATE alert_recipients
      SET
        name = $1,
        email = $2,
        is_active = $3
      WHERE id = $4
        AND user_id = $5
      RETURNING id, name, email, is_active, created_at`,
      [
        name.trim(),
        email.trim().toLowerCase(),
        isActive ?? true,
        recipientId,
        request.user.id,
      ],
    );

    if (result.rows.length === 0) {
      return response.status(404).json({
        success: false,
        message: "Destinatario nao encontrado.",
      });
    }

    return response.status(200).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return response.status(409).json({
        success: false,
        message: "Este e-mail ja pertence a outro destinatario.",
      });
    }

    console.error("Erro ao atualizar destinatario:", error);

    return response.status(500).json({
      success: false,
      message: "Falha ao atualizar destinatario.",
    });
  }
}

async function deleteRecipient(request, response) {
  const recipientId = parseRecipientId(request.params.id);

  if (!recipientId) {
    return response.status(400).json({
      success: false,
      message: "Id do destinatario invalido.",
    });
  }

  try {
    const result = await db.query(
      "DELETE FROM alert_recipients WHERE id = $1 AND user_id = $2 RETURNING id",
      [recipientId, request.user.id],
    );

    if (result.rows.length === 0) {
      return response.status(404).json({
        success: false,
        message: "Destinatario nao encontrado.",
      });
    }

    return response.status(200).json({
      success: true,
      message: "Destinatario excluido com sucesso.",
    });
  } catch (error) {
    console.error("Erro ao excluir destinatario:", error);

    return response.status(500).json({
      success: false,
      message: "Falha ao excluir destinatario.",
    });
  }
}

module.exports = {
  listRecipients,
  createRecipient,
  updateRecipient,
  deleteRecipient,
};
