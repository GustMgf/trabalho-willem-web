const express = require("express");

const recipientController = require("../controllers/recipientController");

const router = express.Router();

router.get("/", recipientController.listRecipients);
router.post("/", recipientController.createRecipient);
router.put("/:id", recipientController.updateRecipient);
router.delete("/:id", recipientController.deleteRecipient);

module.exports = router;
