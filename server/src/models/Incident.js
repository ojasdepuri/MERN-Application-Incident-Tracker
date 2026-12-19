const mongoose = require("mongoose");

const timelineEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["open", "investigating", "resolved"],
      required: true,
    },
    note: { type: String, trim: true, maxlength: 500, default: "" },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 2000, default: "" },
    service: { type: String, required: true, trim: true },
    environment: { type: String, enum: ["dev", "staging", "prod"], required: true },
    cloudProvider: { type: String, enum: ["AWS", "Azure", "GCP", "Other"], default: "Other" },
    region: { type: String, trim: true, default: "" },
    affectedResource: { type: String, trim: true, default: "" },
    severity: { type: String, enum: ["low", "medium", "high", "critical"], required: true },
    status: { type: String, enum: ["open", "investigating", "resolved"], default: "open" },
    rootCause: { type: String, trim: true, maxlength: 2000, default: "" },
    resolution: { type: String, trim: true, maxlength: 2000, default: "" },
    timeline: { type: [timelineEntrySchema], default: [] },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

incidentSchema.index({ service: 1 });
incidentSchema.index({ environment: 1 });
incidentSchema.index({ status: 1 });
incidentSchema.index({ severity: 1 });
incidentSchema.index({ createdAt: -1 });
incidentSchema.index({ title: "text", description: "text" });

module.exports = mongoose.model("Incident", incidentSchema);
