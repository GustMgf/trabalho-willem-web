const express = require("express");

const eventController = require("../controllers/eventController");
const monitorController = require("../controllers/monitorController");

const router = express.Router();

router.get("/", monitorController.listMonitors);
router.get("/:id/events", eventController.listMonitorEvents);
router.get("/:id", monitorController.getMonitorById);
router.post("/", monitorController.createMonitor);
router.post("/:id/check", monitorController.checkMonitor);
router.put("/:id", monitorController.updateMonitor);
router.delete("/:id", monitorController.deleteMonitor);

module.exports = router;
