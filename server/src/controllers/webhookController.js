const Incident = require("../models/Incident");
const { mapAlert } = require("../utils/alertMapper");

async function receiveAlert(req, res) {
  const incident = await Incident.create({
    ...mapAlert(req.body),
    timeline: [{ status: "open", note: "Created from monitoring alert", at: new Date() }],
  });
  return res.status(201).json({ success: true, data: incident });
}

module.exports = { receiveAlert };
