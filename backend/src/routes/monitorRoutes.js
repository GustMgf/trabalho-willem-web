const express = require("express");

const monitorController = require("../controllers/monitorController");

const router = express.Router();

router.get("/", monitorController.listMonitors);
router.get("/:id", monitorController.getMonitorById);
router.post("/", monitorController.createMonitor);
router.put("/:id", monitorController.updateMonitor);
router.delete("/:id", monitorController.deleteMonitor);

module.exports = router;
