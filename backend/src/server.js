const express = require("express");
const cors = require("cors");

require("dotenv").config();

const db = require("./database/db");
const alertRoutes = require("./routes/alertRoutes");
const authRoutes = require("./routes/authRoutes");
const eventRoutes = require("./routes/eventRoutes");
const { ensureDatabaseSchema } = require("./database/migrations");
const { authenticate } = require("./middlewares/authMiddleware");
const monitorScheduler = require("./jobs/monitorScheduler");
const monitorRoutes = require("./routes/monitorRoutes");
const recipientRoutes = require("./routes/recipientRoutes");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
  }),
);

app.use(express.json());

app.use("/api/auth", authRoutes);

app.get("/api/health", async (request, response) => {
  try {
    const result = await db.query("SELECT NOW() AS database_time");

    return response.status(200).json({
      success: true,
      message: "API do MonitorFlow funcionando.",
      database: "conectado",
      databaseTime: result.rows[0].database_time,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Erro ao conectar no banco:", error);

    return response.status(500).json({
      success: false,
      message: "Falha ao conectar ao banco de dados.",
    });
  }
});

app.use("/api/monitors", authenticate, monitorRoutes);
app.use("/api/events", authenticate, eventRoutes);
app.use("/api/recipients", authenticate, recipientRoutes);
app.use("/api/alerts", authenticate, alertRoutes);

app.use((request, response) => {
  return response.status(404).json({
    success: false,
    message: "Rota não encontrada.",
  });
});

async function startServer() {
  try {
    await ensureDatabaseSchema();

    app.listen(PORT, () => {
      console.log(`API do MonitorFlow rodando em http://localhost:${PORT}`);
      monitorScheduler.startMonitorScheduler();
    });
  } catch (error) {
    console.error("Erro ao preparar banco de dados:", error);
    process.exit(1);
  }
}

startServer();
