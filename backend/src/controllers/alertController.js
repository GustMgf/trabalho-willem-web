const db = require("../database/db");

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

function parseLimit(value) {
  if (value === undefined) {
    return DEFAULT_LIMIT;
  }

  const limit = Number(value);

  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    return null;
  }

  return limit;
}

async function listAlerts(request, response) {
  const limit = parseLimit(request.query.limit);

  if (!limit) {
    return response.status(400).json({
      success: false,
      message: "O filtro limit deve ser um inteiro entre 1 e 100.",
    });
  }

  try {
    const result = await db.query(
      `SELECT
        ea.id,
        ea.monitor_id,
        ea.event_id,
        ea.recipient_email,
        ea.alert_type,
        ea.sent_at,
        ea.delivery_status,
        m.name AS monitor_name,
        m.url AS monitor_url
      FROM email_alerts ea
      INNER JOIN monitors m ON m.id = ea.monitor_id
      WHERE m.user_id = $2
      ORDER BY ea.sent_at DESC
      LIMIT $1`,
      [limit, request.user.id],
    );

    return response.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Erro ao listar alertas:", error);

    return response.status(500).json({
      success: false,
      message: "Falha ao listar alertas.",
    });
  }
}

module.exports = {
  listAlerts,
};
