const mongoose = require("mongoose");
const connectDB = require("../src/config/db");
const Incident = require("../src/models/Incident");
const migrateUsers = require("../src/config/migrateUsers");

const services = ["payments-api", "auth-service", "orders-db", "frontend-cdn"];
const environments = ["dev", "staging", "prod"];
const providers = ["AWS", "Azure", "GCP", "Other"];
const regions = ["us-east-1", "westeurope", "us-central1", "ap-southeast-2"];
const severities = ["low", "medium", "high", "critical"];
const scenarios = [
  ["Elevated API latency", "Response times exceeded the service objective."],
  ["Intermittent authentication failures", "Users reported occasional sign-in failures."],
  ["Database connection pool exhausted", "Connection usage exceeded the configured pool."],
  ["Static assets returning errors", "The edge cache returned intermittent 5xx responses."],
  ["Payment processing delays", "Payment requests took longer than expected to complete."],
  ["Elevated error rate detected", "The application error rate crossed its alert threshold."],
  ["Service health check failing", "The readiness endpoint did not respond successfully."],
  ["Resource utilization above threshold", "Compute utilization remained above the expected range."],
];

function createSample(index, now) {
  const service = services[index % services.length];
  const status = ["open", "investigating", "resolved"][index % 3];
  const createdAt = new Date(now - (index % 30) * 24 * 60 * 60 * 1000 - index * 60000);
  const resolvedAt =
    status === "resolved"
      ? new Date(createdAt.getTime() + (30 + index * 13) * 60000)
      : null;
  const title = `[Demo] ${scenarios[index % scenarios.length][0]} #${index + 1}`;
  const timeline = [{ status: "open", note: "Incident created", at: createdAt }];

  if (status !== "open") {
    timeline.push({
      status: "investigating",
      note: "On-call engineer began investigation",
      at: new Date(createdAt.getTime() + 10 * 60000),
    });
  }
  if (status === "resolved") {
    timeline.push({ status: "resolved", note: "Mitigation verified", at: resolvedAt });
  }

  return {
    title,
    description: `${scenarios[index % scenarios.length][1]} Affected service: ${service}.`,
    service,
    environment: environments[index % environments.length],
    cloudProvider: providers[index % providers.length],
    region: regions[index % regions.length],
    affectedResource: `${service}-${index + 1}`,
    severity: severities[index % severities.length],
    status,
    rootCause: status === "resolved" ? "Transient resource saturation" : "",
    resolution: status === "resolved" ? "Capacity was restored and monitored." : "",
    resolvedAt,
    timeline,
    createdAt,
    updatedAt: resolvedAt || createdAt,
  };
}

async function seedDemo() {
  await connectDB();
  await migrateUsers();

  const samples = Array.from({ length: 40 }, (_, index) =>
    createSample(index, Date.now())
  );
  const titles = samples.map(({ title }) => title);
  const existing = await Incident.find({ title: { $in: titles } }).distinct("title");
  const existingTitles = new Set(existing);
  const missing = samples.filter(({ title }) => !existingTitles.has(title));

  if (missing.length) await Incident.insertMany(missing);
  console.log(
    missing.length
      ? `Added ${missing.length} demo incidents. Existing incidents were preserved.`
      : "Demo incidents already exist; no changes made."
  );
  await mongoose.disconnect();
}

seedDemo().catch(async (error) => {
  console.error("Unable to seed demo incidents:", error);
  if (mongoose.connection.readyState) await mongoose.disconnect();
  process.exitCode = 1;
});
