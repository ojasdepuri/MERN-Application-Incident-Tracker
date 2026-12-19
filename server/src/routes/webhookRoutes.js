const express = require("express");
const { receiveAlert } = require("../controllers/webhookController");
const validate = require("../middleware/validate");
const { alertPayload } = require("../validators/incidentValidator");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();
router.post("/alerts", validate(alertPayload), asyncHandler(receiveAlert));

module.exports = router;
