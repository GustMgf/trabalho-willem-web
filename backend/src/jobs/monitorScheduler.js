const cron = require("node-cron");

const db = require("../database/db");
const monitorCheckService = require("../services/monitorCheckService");

let isRunning = false;

async function getPendingMonitors() {
  const result = await db.query(
    `SELECT *
    FROM monitors
    WHERE is_active = TRUE
      AND user_id IS NOT NULL
      AND (
        last_checked_at IS NULL
        OR NOW() >= last_checked_at + (interval_minutes * INTERVAL '1 minute')
      )
    ORDER BY last_checked_at ASC NULLS FIRST, id ASC`,
  );

  return result.rows;
}

async function runPendingMonitorChecks() {
  if (isRunning) {
    console.log("Verificacao automatica ja em andamento. Nova rodada ignorada.");
    return {
      skipped: true,
      pendingCount: 0,
      checkedCount: 0,
    };
  }

  isRunning = true;

  try {
    console.log("Iniciando rodada de verificacao automatica de monitores.");

    const pendingMonitors = await getPendingMonitors();

    console.log(`Monitores pendentes para verificacao: ${pendingMonitors.length}.`);

    let checkedCount = 0;

    for (const monitor of pendingMonitors) {
      try {
        await monitorCheckService.checkMonitor(monitor);
        checkedCount += 1;
      } catch (error) {
        console.error(`Erro ao verificar monitor ${monitor.id}:`, error);
      }
    }

    return {
      skipped: false,
      pendingCount: pendingMonitors.length,
      checkedCount,
    };
  } catch (error) {
    console.error("Erro na rodada de verificacao automatica:", error);
    throw error;
  } finally {
    isRunning = false;
  }
}

function startMonitorScheduler() {
  cron.schedule("* * * * *", () => {
    runPendingMonitorChecks().catch(() => {});
  });

  setTimeout(() => {
    runPendingMonitorChecks().catch(() => {});
  }, 5000);

  console.log("Agendador de monitores iniciado. Rodando a cada 1 minuto.");
}

module.exports = {
  runPendingMonitorChecks,
  startMonitorScheduler,
};
