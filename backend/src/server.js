const express = require("express");
const cors = require("cors");

require("dotenv").config();

const app = express();

const PORT = process.env.PORT || 3001;

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
  }),
);

app.use(express.json());

app.get("/api/health", (request, response) => {
  return response.status(200).json({
    success: true,
    message: "API do MonitorFlow funcionando.",
    timestamp: new Date().toISOString(),
  });
});

app.use((request, response) => {
  return response.status(404).json({
    success: false,
    message: "Rota não encontrada.",
  });
});

app.listen(PORT, () => {
  console.log(`API do MonitorFlow rodando em http://localhost:${PORT}`);
});
