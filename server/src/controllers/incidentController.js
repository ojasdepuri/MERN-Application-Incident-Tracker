const mongoose = require("mongoose");
const Incident = require("../models/Incident");
const AppError = require("../utils/AppError");
const { canTransition } = require("../utils/statusTransitions");

async function createIncident(req, res) {
  const incident = await Incident.create({
    ...req.body,
    timeline: [{ status: "open", note: "Incident created", at: new Date() }],
  });
  return res.status(201).json({ success: true, data: incident });
}

async function listIncidents(req, res) {
  const { page, limit, sort, q, ...filters } = req.validatedQuery;
  const query = { ...filters };
  if (q) query.$text = { $search: q };

  const [incidents, total] = await Promise.all([
    Incident.find(query)
      .sort({ createdAt: sort === "oldest" ? 1 : -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Incident.countDocuments(query),
  ]);
  return res.json({
    success: true,
    data: incidents,
    meta: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

async function getIncident(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError("Invalid incident id", 400);
  }
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new AppError("Incident not found", 404);
  return res.json({ success: true, data: incident });
}

async function updateIncident(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError("Invalid incident id", 400);
  }
  const incident = await Incident.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!incident) throw new AppError("Incident not found", 404);
  return res.json({ success: true, data: incident });
}

async function changeStatus(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError("Invalid incident id", 400);
  }
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new AppError("Incident not found", 404);

  if (!canTransition(incident.status, req.body.status)) {
    throw new AppError(
      `Cannot change status from "${incident.status}" to "${req.body.status}".`,
      400
    );
  }

  incident.status = req.body.status;
  incident.resolvedAt = req.body.status === "resolved" ? new Date() : null;
  incident.timeline.push({
    status: req.body.status,
    note: req.body.note || "",
    at: new Date(),
  });
  await incident.save();
  return res.json({ success: true, data: incident });
}

async function deleteIncident(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError("Invalid incident id", 400);
  }
  const incident = await Incident.findByIdAndDelete(req.params.id);
  if (!incident) throw new AppError("Incident not found", 404);
  return res.json({ success: true, data: { id: incident.id } });
}

module.exports = {
  createIncident,
  listIncidents,
  getIncident,
  updateIncident,
  changeStatus,
  deleteIncident,
};
