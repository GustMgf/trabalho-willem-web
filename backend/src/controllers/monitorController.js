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
  const { name, url, intervalMinutes, isActive } = data;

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

  return null;
}

async function listMonitors(request, response) {
  try {
    const result = await db.query(
      "SELECT * FROM monitors ORDER BY created_at DESC, id DESC",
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
    const result = await db.query("SELECT * FROM monitors WHERE id = $1", [
      monitorId,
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

  const { name, url, intervalMinutes, isActive } = request.body;

  try {
    const result = await db.query(
      `INSERT INTO monitors (
        name,
        url,
        interval_minutes,
        is_active,
        current_status,
        created_at,
        updated_at
      )
      VALUES ($1, $2, $3, $4, 'unknown', NOW(), NOW())
      RETURNING *`,
      [name.trim(), url.trim(), intervalMinutes, isActive ?? true],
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

  const { name, url, intervalMinutes, isActive } = request.body;

  try {
    const result = await db.query(
      `UPDATE monitors
      SET
        name = $1,
        url = $2,
        interval_minutes = $3,
        is_active = $4,
        updated_at = NOW()
      WHERE id = $5
      RETURNING *`,
      [name.trim(), url.trim(), intervalMinutes, isActive ?? true, monitorId],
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
      "DELETE FROM monitors WHERE id = $1 RETURNING id",
      [monitorId],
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
    const monitorResult = await db.query("SELECT * FROM monitors WHERE id = $1", [
      monitorId,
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

module.exports = {
  listMonitors,
  getMonitorById,
  createMonitor,
  updateMonitor,
  deleteMonitor,
  checkMonitor,
};
