const db = require("../database/db");
const emailAlertService = require("./emailAlertService");

const CHECK_TIMEOUT_MS = 10000;

function getErrorMessage(error) {
  if (error.name === "AbortError") {
    return "Tempo limite de 10 segundos excedido.";
  }

  return "Nao foi possivel acessar a URL do monitor.";
}

async function fetchMonitorUrl(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
  const startedAt = Date.now();

  try {
    const result = await fetch(url, {
      method: "GET",
      signal: controller.signal,
    });

    return {
      status: result.status >= 200 && result.status <= 399 ? "online" : "offline",
      statusCode: result.status,
      responseTimeMs: Date.now() - startedAt,
      errorMessage:
        result.status >= 400 ? `HTTP ${result.status} retornado pela URL.` : null,
    };
  } catch (error) {
    return {
      status: "offline",
      statusCode: null,
      responseTimeMs: Date.now() - startedAt,
      errorMessage: getErrorMessage(error),
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function checkMonitor(monitor) {
  const previousStatus = monitor.current_status;
  const checkResult = await fetchMonitorUrl(monitor.url);
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    const updatedMonitorResult = await client.query(
      `UPDATE monitors
      SET
        current_status = $1,
        last_status_code = $2,
        last_response_time_ms = $3,
        last_checked_at = NOW(),
        last_error = $4,
        updated_at = NOW()
      WHERE id = $5
      RETURNING *`,
      [
        checkResult.status,
        checkResult.statusCode,
        checkResult.responseTimeMs,
        checkResult.errorMessage,
        monitor.id,
      ],
    );

    const eventResult = await client.query(
      `INSERT INTO monitor_events (
        monitor_id,
        status,
        status_code,
        response_time_ms,
        error_message
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *`,
      [
        monitor.id,
        checkResult.status,
        checkResult.statusCode,
        checkResult.responseTimeMs,
        checkResult.errorMessage,
      ],
    );

    await client.query("COMMIT");

    const updatedMonitor = updatedMonitorResult.rows[0];
    const event = eventResult.rows[0];
    const result = {
      monitorId: monitor.id,
      url: monitor.url,
      status: checkResult.status,
      statusCode: checkResult.statusCode,
      responseTimeMs: checkResult.responseTimeMs,
      errorMessage: checkResult.errorMessage,
      checkedAt: event.checked_at,
    };

    try {
      await emailAlertService.sendStatusChangeAlerts({
        previousStatus,
        monitor: updatedMonitor,
        event,
        checkResult: result,
      });
    } catch (error) {
      console.error("Erro ao processar alertas por e-mail:", error);
    }

    return {
      monitor: updatedMonitor,
      event,
      result,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  checkMonitor,
};
