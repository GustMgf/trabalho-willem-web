const db = require("../database/db");
const monitorCheckService = require("../services/monitorCheckService");

function parseMonitorId(id) {
  const monitorId = Number(id);

  if (!Number.isInteger(monitorId) || monitorId < 1) {
    return null;
  }

  return monitorId;
}

function isValidHttpUrl(url) {
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:";
  } catch (error) {
    return false;
  }
}

function validateMonitorData(data) {
  const { name, url, intervalMinutes, isActive, sslExpiresAt, domainExpiresAt } = data;

  if (!name || typeof name !== "string" || name.trim() === "") {
    return "O campo name e obrigatorio.";
  }

  if (!url || typeof url !== "string" || !isValidHttpUrl(url)) {
    return "O campo url e obrigatorio e deve ser uma URL http ou https valida.";
  }

  if (!Number.isInteger(intervalMinutes) || intervalMinutes < 1) {
    return "O campo intervalMinutes deve ser um numero inteiro maior ou igual a 1.";
  }

  if (isActive !== undefined && typeof isActive !== "boolean") {
    return "O campo isActive deve ser booleano.";
  }

  if (!isValidOptionalDate(sslExpiresAt)) {
    return "O campo sslExpiresAt deve estar no formato YYYY-MM-DD.";
  }

  if (!isValidOptionalDate(domainExpiresAt)) {
    return "O campo domainExpiresAt deve estar no formato YYYY-MM-DD.";
  }

  return null;
}

function isValidOptionalDate(value) {
  if (value === undefined || value === null || value === "") {
    return true;
  }

  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function normalizeOptionalDate(value) {
  return value ? value : null;
}

function hasDuplicateValues(values) {
  return new Set(values).size !== values.length;
}

function validateRecipientIds(recipientIds) {
  if (!Array.isArray(recipientIds)) {
    return "O campo recipientIds deve ser um array.";
  }

  const hasInvalidId = recipientIds.some(
    (recipientId) => !Number.isInteger(recipientId) || recipientId < 1,
  );

  if (hasInvalidId) {
    return "Todos os recipientIds devem ser inteiros positivos.";
  }

  if (hasDuplicateValues(recipientIds)) {
    return "Nao envie recipientIds duplicados.";
  }

  return null;
}

async function getRecipientsByMonitorId(monitorId, userId, queryExecutor = db) {
  const result = await queryExecutor.query(
    `SELECT
      ar.id,
      ar.name,
      ar.email,
      ar.is_active,
      ar.created_at
    FROM alert_recipients ar
    INNER JOIN monitor_recipients mr ON mr.recipient_id = ar.id
    WHERE mr.monitor_id = $1
      AND ar.user_id = $2
    ORDER BY ar.name ASC`,
    [monitorId, userId],
  );

  return result.rows;
}

async function listMonitors(request, response) {
  try {
    const result = await db.query(
      "SELECT * FROM monitors WHERE user_id = $1 ORDER BY created_at DESC, id DESC",
      [request.user.id],
    );

    return response.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Erro ao listar monitores:", error);

    return response.status(500).json({
      success: false,
      message: "Falha ao listar monitores.",
    });
  }
}

async function getMonitorById(request, response) {
  const monitorId = parseMonitorId(request.params.id);

  if (!monitorId) {
    return response.status(400).json({
      success: false,
      message: "Id do monitor invalido.",
    });
  }

  try {
    const result = await db.query("SELECT * FROM monitors WHERE id = $1 AND user_id = $2", [
      monitorId,
      request.user.id,
    ]);

    if (result.rows.length === 0) {
      return response.status(404).json({
        success: false,
        message: "Monitor nao encontrado.",
      });
    }

    return response.status(200).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Erro ao buscar monitor:", error);

    return response.status(500).json({
      success: false,
      message: "Falha ao buscar monitor.",
    });
  }
}

async function createMonitor(request, response) {
  const validationError = validateMonitorData(request.body);

  if (validationError) {
    return response.status(400).json({
      success: false,
      message: validationError,
    });
  }

  const { name, url, intervalMinutes, isActive, sslExpiresAt, domainExpiresAt } = request.body;

  try {
    const result = await db.query(
      `INSERT INTO monitors (
        name,
        url,
        interval_minutes,
        is_active,
        user_id,
        ssl_expires_at,
        domain_expires_at,
        current_status,
        created_at,
        updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'unknown', NOW(), NOW())
      RETURNING *`,
      [
        name.trim(),
        url.trim(),
        intervalMinutes,
        isActive ?? true,
        request.user.id,
        normalizeOptionalDate(sslExpiresAt),
        normalizeOptionalDate(domainExpiresAt),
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
        message: "Ja existe um monitor cadastrado com esta URL.",
      });
    }

    console.error("Erro ao criar monitor:", error);

    return response.status(500).json({
      success: false,
      message: "Falha ao criar monitor.",
    });
  }
}

async function updateMonitor(request, response) {
  const monitorId = parseMonitorId(request.params.id);

  if (!monitorId) {
    return response.status(400).json({
      success: false,
      message: "Id do monitor invalido.",
    });
  }

  const validationError = validateMonitorData(request.body);

  if (validationError) {
    return response.status(400).json({
      success: false,
      message: validationError,
    });
  }

  const { name, url, intervalMinutes, isActive, sslExpiresAt, domainExpiresAt } = request.body;

  try {
    const result = await db.query(
      `UPDATE monitors
      SET
        name = $1,
        url = $2,
        interval_minutes = $3,
        is_active = $4,
        ssl_expires_at = $5,
        domain_expires_at = $6,
        updated_at = NOW()
      WHERE id = $7
        AND user_id = $8
      RETURNING *`,
      [
        name.trim(),
        url.trim(),
        intervalMinutes,
        isActive ?? true,
        normalizeOptionalDate(sslExpiresAt),
        normalizeOptionalDate(domainExpiresAt),
        monitorId,
        request.user.id,
      ],
    );

    if (result.rows.length === 0) {
      return response.status(404).json({
        success: false,
        message: "Monitor nao encontrado.",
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
        message: "Esta URL ja pertence a outro monitor.",
      });
    }

    console.error("Erro ao atualizar monitor:", error);

    return response.status(500).json({
      success: false,
      message: "Falha ao atualizar monitor.",
    });
  }
}

async function deleteMonitor(request, response) {
  const monitorId = parseMonitorId(request.params.id);

  if (!monitorId) {
    return response.status(400).json({
      success: false,
      message: "Id do monitor invalido.",
    });
  }

  try {
    const result = await db.query(
      "DELETE FROM monitors WHERE id = $1 AND user_id = $2 RETURNING id",
      [monitorId, request.user.id],
    );

    if (result.rows.length === 0) {
      return response.status(404).json({
        success: false,
        message: "Monitor nao encontrado.",
      });
    }

    return response.status(200).json({
      success: true,
      message: "Monitor excluido com sucesso.",
    });
  } catch (error) {
    console.error("Erro ao excluir monitor:", error);

    return response.status(500).json({
      success: false,
      message: "Falha ao excluir monitor.",
    });
  }
}

async function checkMonitor(request, response) {
  const monitorId = parseMonitorId(request.params.id);

  if (!monitorId) {
    return response.status(400).json({
      success: false,
      message: "Id do monitor invalido.",
    });
  }

  try {
    const monitorResult = await db.query("SELECT * FROM monitors WHERE id = $1 AND user_id = $2", [
      monitorId,
      request.user.id,
    ]);

    if (monitorResult.rows.length === 0) {
      return response.status(404).json({
        success: false,
        message: "Monitor nao encontrado.",
      });
    }

    const monitor = monitorResult.rows[0];

    if (!monitor.is_active) {
      return response.status(400).json({
        success: false,
        message: "Monitor inativo nao pode ser verificado.",
      });
    }

    const check = await monitorCheckService.checkMonitor(monitor);

    return response.status(200).json({
      success: true,
      message: "Verificacao do monitor concluida.",
      data: check.result,
    });
  } catch (error) {
    console.error("Erro ao verificar monitor:", error);

    return response.status(500).json({
      success: false,
      message: "Falha ao verificar monitor.",
    });
  }
}

async function listMonitorRecipients(request, response) {
  const monitorId = parseMonitorId(request.params.id);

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

    const recipients = await getRecipientsByMonitorId(monitorId, request.user.id);

    return response.status(200).json({
      success: true,
      data: recipients,
    });
  } catch (error) {
    console.error("Erro ao listar destinatarios do monitor:", error);

    return response.status(500).json({
      success: false,
      message: "Falha ao listar destinatarios do monitor.",
    });
  }
}

async function updateMonitorRecipients(request, response) {
  const monitorId = parseMonitorId(request.params.id);

  if (!monitorId) {
    return response.status(400).json({
      success: false,
      message: "Id do monitor invalido.",
    });
  }

  const { recipientIds } = request.body;
  const validationError = validateRecipientIds(recipientIds);

  if (validationError) {
    return response.status(400).json({
      success: false,
      message: validationError,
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

    if (recipientIds.length > 0) {
      const recipientsResult = await db.query(
        "SELECT id FROM alert_recipients WHERE id = ANY($1::int[]) AND user_id = $2",
        [recipientIds, request.user.id],
      );
      const existingRecipientIds = recipientsResult.rows.map((recipient) =>
        Number(recipient.id),
      );
      const missingRecipientIds = recipientIds.filter(
        (recipientId) => !existingRecipientIds.includes(recipientId),
      );

      if (missingRecipientIds.length > 0) {
        return response.status(400).json({
          success: false,
          message: `Destinatarios nao encontrados: ${missingRecipientIds.join(", ")}.`,
        });
      }
    }

    const client = await db.connect();

    try {
      await client.query("BEGIN");

      await client.query("DELETE FROM monitor_recipients WHERE monitor_id = $1", [
        monitorId,
      ]);

      for (const recipientId of recipientIds) {
        await client.query(
          `INSERT INTO monitor_recipients (
            monitor_id,
            recipient_id
          )
          VALUES ($1, $2)`,
          [monitorId, recipientId],
        );
      }

      const recipients = await getRecipientsByMonitorId(monitorId, request.user.id, client);

      await client.query("COMMIT");

      return response.status(200).json({
        success: true,
        message: "Destinatarios atualizados com sucesso.",
        data: recipients,
      });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Erro ao atualizar destinatarios do monitor:", error);

    return response.status(500).json({
      success: false,
      message: "Falha ao atualizar destinatarios do monitor.",
    });
  }
}

module.exports = {
  listMonitors,
  getMonitorById,
  createMonitor,
  updateMonitor,
  deleteMonitor,
  checkMonitor,
  listMonitorRecipients,
  updateMonitorRecipients,
};
