const Joi = require("joi");

const enums = {
  environment: ["dev", "staging", "prod"],
  cloudProvider: ["AWS", "Azure", "GCP", "Other"],
  severity: ["low", "medium", "high", "critical"],
  status: ["open", "investigating", "resolved"],
};

const createIncident = Joi.object({
  title: Joi.string().trim().min(5).max(120).required(),
  description: Joi.string().trim().max(2000).allow("").default(""),
  service: Joi.string().trim().min(1).required(),
  environment: Joi.string().valid(...enums.environment).required(),
  cloudProvider: Joi.string().valid(...enums.cloudProvider).default("Other"),
  region: Joi.string().trim().allow("").default(""),
  affectedResource: Joi.string().trim().allow("").default(""),
  severity: Joi.string().valid(...enums.severity).required(),
  rootCause: Joi.string().trim().max(2000).allow("").default(""),
  resolution: Joi.string().trim().max(2000).allow("").default(""),
}).unknown(false);

const updateIncident = Joi.object({
  title: Joi.string().trim().min(5).max(120),
  description: Joi.string().trim().max(2000).allow(""),
  service: Joi.string().trim().min(1),
  environment: Joi.string().valid(...enums.environment),
  cloudProvider: Joi.string().valid(...enums.cloudProvider),
  region: Joi.string().trim().allow(""),
  affectedResource: Joi.string().trim().allow(""),
  severity: Joi.string().valid(...enums.severity),
  rootCause: Joi.string().trim().max(2000).allow(""),
  resolution: Joi.string().trim().max(2000).allow(""),
})
  .min(1)
  .unknown(false);

const changeStatus = Joi.object({
  status: Joi.string().valid(...enums.status).required(),
  note: Joi.string().trim().max(500).allow("").default(""),
}).unknown(false);

const listIncidents = Joi.object({
  environment: Joi.string().valid(...enums.environment),
  severity: Joi.string().valid(...enums.severity),
  status: Joi.string().valid(...enums.status),
  service: Joi.string().trim().min(1),
  cloudProvider: Joi.string().valid(...enums.cloudProvider),
  region: Joi.string().trim().min(1),
  q: Joi.string().trim().max(120).allow(""),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sort: Joi.string().valid("newest", "oldest").default("newest"),
}).unknown(false);

const alertPayload = Joi.object({
  source: Joi.string().trim().max(120).allow("").default(""),
  alertName: Joi.string().trim().min(1).max(100).required(),
  service: Joi.string().trim().min(1).required(),
  environment: Joi.string().valid(...enums.environment).required(),
  region: Joi.string().trim().allow("").default(""),
  level: Joi.string().valid("info", "warning", "error", "critical").required(),
  message: Joi.string().trim().max(2000).allow("").default(""),
  cloudProvider: Joi.string().valid(...enums.cloudProvider).default("Other"),
}).unknown(false);

module.exports = { createIncident, updateIncident, changeStatus, listIncidents, alertPayload };
