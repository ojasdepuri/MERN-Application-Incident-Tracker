const express = require("express");
const controller = require("../controllers/incidentController");
const validate = require("../middleware/validate");
const schemas = require("../validators/incidentValidator");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router
  .route("/")
  .post(validate(schemas.createIncident), asyncHandler(controller.createIncident))
  .get(validate(schemas.listIncidents, "query"), asyncHandler(controller.listIncidents));
router.patch(
  "/:id/status",
  validate(schemas.changeStatus),
  asyncHandler(controller.changeStatus)
);
router
  .route("/:id")
  .get(asyncHandler(controller.getIncident))
  .patch(validate(schemas.updateIncident), asyncHandler(controller.updateIncident))
  .delete(asyncHandler(controller.deleteIncident));

module.exports = router;
