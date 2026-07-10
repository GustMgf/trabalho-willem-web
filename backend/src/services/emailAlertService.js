const nodemailer = require("nodemailer");

const db = require("../database/db");

function getTransporter() {
  return nodemailer.createTransport({
    host: process.env.MAIL_HOST,
    port: Number(process.env.MAIL_PORT),
    secure: false,
  });
}

function getAlertType(previousStatus, currentStatus) {
  if (previousStatus !== "offline" && currentStatus === "offline") {
    return "offline";
  }

  if (previousStatus === "offline" && currentStatus === "online") {
    return "recovery";
  }

  return null;
}

function getSubject(alertType, monitorName) {
  if (alertType === "offline") {
    return `[MonitorFlow] Site indisponível: ${monitorName}`;
  }

  return `[MonitorFlow] Site recuperado: ${monitorName}`;
}

function formatOptionalLine(label, value) {
  if (value === null || value === undefined) {
    return null;
  }

  return `${label}: ${value}`;
}

function buildEmailBody({ monitor, checkResult }) {
  const lines = [
    "Alerta do MonitorFlow",
    "",
    `Monitor: ${monitor.name}`,
    `URL: ${monitor.url}`,
    `Status atual: ${checkResult.status}`,
    formatOptionalLine("Código HTTP", checkResult.statusCode),
    formatOptionalLine("Tempo de resposta (ms)", checkResult.responseTimeMs),
    formatOptionalLine("Erro", checkResult.errorMessage),
    `Verificado em: ${new Date(checkResult.checkedAt).toLocaleString("pt-BR")}`,
  ];

  return lines.filter((line) => line !== null).join("\n");
}

async function getActiveRecipients(monitorId) {
  const result = await db.query(
    `SELECT
      ar.email
    FROM alert_recipients ar
    INNER JOIN monitor_recipients mr ON mr.recipient_id = ar.id
    WHERE mr.monitor_id = $1
      AND ar.is_active = TRUE
      AND ar.user_id = (
        SELECT user_id
        FROM monitors
        WHERE id = $1
      )
    ORDER BY ar.name ASC`,
    [monitorId],
  );

  return result.rows;
}

async function saveEmailAlert({
  monitorId,
  eventId,
  recipientEmail,
  alertType,
  deliveryStatus,
}) {
  await db.query(
    `INSERT INTO email_alerts (
      monitor_id,
      event_id,
      recipient_email,
      alert_type,
      sent_at,
      delivery_status
    )
    VALUES ($1, $2, $3, $4, NOW(), $5)`,
    [monitorId, eventId, recipientEmail, alertType, deliveryStatus],
  );
}

async function sendStatusChangeAlerts({
  previousStatus,
  monitor,
  event,
  checkResult,
}) {
  const alertType = getAlertType(previousStatus, checkResult.status);

  if (!alertType) {
    return [];
  }

  const recipients = await getActiveRecipients(monitor.id);

  if (recipients.length === 0) {
    return [];
  }

  const transporter = getTransporter();
  const subject = getSubject(alertType, monitor.name);
  const text = buildEmailBody({ monitor, checkResult });
  const results = [];

  for (const recipient of recipients) {
    try {
      await transporter.sendMail({
        from: process.env.MAIL_FROM,
        to: recipient.email,
        subject,
        text,
      });

      await saveEmailAlert({
        monitorId: monitor.id,
        eventId: event.id,
        recipientEmail: recipient.email,
        alertType,
        deliveryStatus: "sent",
      });

      results.push({
        recipientEmail: recipient.email,
        alertType,
        deliveryStatus: "sent",
      });
    } catch (error) {
      console.error(`Erro ao enviar alerta para ${recipient.email}:`, error);

      await saveEmailAlert({
        monitorId: monitor.id,
        eventId: event.id,
        recipientEmail: recipient.email,
        alertType,
        deliveryStatus: "failed",
      });

      results.push({
        recipientEmail: recipient.email,
        alertType,
        deliveryStatus: "failed",
      });
    }
  }

  return results;
}

module.exports = {
  sendStatusChangeAlerts,
};
