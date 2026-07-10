const db = require("../database/db");

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;
const VALID_STATUSES = ["online", "offline", "unknown"];

function parsePositiveInteger(value) {
  const parsedValue = Number(value);

  if (!Number.isInteger(parsedValue) || parsedValue < 1) {
    return null;
  }

  return parsedValue;
}

function parseLimit(value) {
  if (value === undefined) {
    return DEFAULT_LIMIT;
  }

  const limit = parsePositiveInteger(value);

  if (!limit || limit > MAX_LIMIT) {
    return null;
  }

  return limit;
}

async function listMonitorEvents(request, response) {
  const monitorId = parsePositiveInteger(request.params.id);

  if (!monitorId) {
    return response.status(400).json({
      success: false,
      message: "Id do monitor invalido.",
    });
  }

  try {
    const monitorResult = await db.query("SELECT id FROM monitors WHERE id = $1 AND user_id = $2", [
      monitorId,
      request.user.id,
    ]);

    if (monitorResult.rows.length === 0) {
      return response.status(404).json({
        success: false,
        message: "Monitor nao encontrado.",
      });
    }

    const eventsResult = await db.query(
      `SELECT
        id,
        monitor_id,
        status,
        status_code,
        response_time_ms,
        error_message,
        checked_at
      FROM monitor_events
      WHERE monitor_id = $1
      ORDER BY checked_at DESC`,
      [monitorId],
    );

    return response.status(200).json({
      success: true,
      data: eventsResult.rows,
    });
  } catch (error) {
    console.error("Erro ao listar eventos do monitor:", error);

    return response.status(500).json({
      success: false,
      message: "Falha ao listar eventos do monitor.",
    });
  }
}

async function listEvents(request, response) {
  const { monitorId, status, limit: limitParam } = request.query;
  const filters = ["m.user_id = $1"];
  const values = [request.user.id];
  const limit = parseLimit(limitParam);

  if (!limit) {
    return response.status(400).json({
      success: false,
      message: "O filtro limit deve ser um inteiro entre 1 e 100.",
    });
  }

  if (monitorId !== undefined) {
    const parsedMonitorId = parsePositiveInteger(monitorId);

    if (!parsedMonitorId) {
      return response.status(400).json({
        success: false,
        message: "O filtro monitorId deve ser um inteiro maior ou igual a 1.",
      });
    }

    values.push(parsedMonitorId);
    filters.push(`e.monitor_id = $${values.length}`);
  }

  if (status !== undefined) {
    if (!VALID_STATUSES.includes(status)) {
      return response.status(400).json({
        success: false,
        message: "O filtro status deve ser online, offline ou unknown.",
      });
    }

    values.push(status);
    filters.push(`e.status = $${values.length}`);
  }

  values.push(limit);

  const whereClause = `WHERE ${filters.join(" AND ")}`;

  try {
    const eventsResult = await db.query(
      `SELECT
        e.id,
        e.monitor_id,
        e.status,
        e.status_code,
        e.response_time_ms,
        e.error_message,
        e.checked_at,
        m.name AS monitor_name,
        m.url AS monitor_url
      FROM monitor_events e
      INNER JOIN monitors m ON m.id = e.monitor_id
      ${whereClause}
      ORDER BY e.checked_at DESC
      LIMIT $${values.length}`,
      values,
    );

    return response.status(200).json({
      success: true,
      data: eventsResult.rows,
    });
  } catch (error) {
    console.error("Erro ao listar historico de eventos:", error);

    return response.status(500).json({
      success: false,
      message: "Falha ao listar historico de eventos.",
    });
  }
}

module.exports = {
  listMonitorEvents,
  listEvents,
};
