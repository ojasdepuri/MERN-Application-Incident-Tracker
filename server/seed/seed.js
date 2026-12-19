const mongoose = require("mongoose");
const connectDB = require("../src/config/db");
const Incident = require("../src/models/Incident");

const services = ["payments-api", "auth-service", "orders-db", "frontend-cdn"];
const environments = ["dev", "staging", "prod"];
const providers = ["AWS", "Azure", "GCP", "Other"];
const regions = ["us-east-1", "westeurope", "us-central1", "ap-southeast-2"];
const severities = ["low", "medium", "high", "critical"];
const titles = [
  "Elevated API latency",
  "Intermittent authentication failures",
  "Database connection pool exhausted",
  "Static assets returning errors",
  "Unexpected payment processing delays",
  "Elevated error rate detected",
  "Service health check failing",
  "Resource utilization above threshold",
];

async function seed() {
  await connectDB();
  await Incident.deleteMany({});
  const now = Date.now();
  const incidents = Array.from({ length: 40 }, (_, index) => {
    const status = ["open", "investigating", "resolved"][index % 3];
    const createdAt = new Date(now - (index % 30) * 24 * 60 * 60 * 1000 - index * 60000);
    const resolvedAt =
      status === "resolved" ? new Date(createdAt.getTime() + (30 + index * 13) * 60000) : null;
    const timeline = [{ status: "open", note: "Incident created", at: createdAt }];
    if (status === "investigating" || status === "resolved") {
      timeline.push({
        status: "investigating",
        note: "On-call engineer began investigation",
        at: new Date(createdAt.getTime() + 10 * 60000),
      });
    }
    if (status === "resolved") {
      timeline.push({
        status: "resolved",
        note: "Mitigation verified",
        at: resolvedAt,
      });
    }
    return {
      title: `${titles[index % titles.length]} #${index + 1}`,
      description: `Automated sample incident affecting ${services[index % services.length]}.`,
      service: services[index % services.length],
      environment: environments[index % environments.length],
      cloudProvider: providers[index % providers.length],
      region: regions[index % regions.length],
      affectedResource: `${services[index % services.length]}-${index + 1}`,
      severity: severities[index % severities.length],
      status,
      rootCause: status === "resolved" ? "Transient resource saturation" : "",
      resolution: status === "resolved" ? "Capacity was restored and monitored." : "",
      resolvedAt,
      timeline,
      createdAt,
      updatedAt: resolvedAt || createdAt,
    };
  });
  await Incident.insertMany(incidents);
  console.log(`Seeded ${incidents.length} incidents.`);
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error("Unable to seed incidents:", error);
  await mongoose.disconnect();
  process.exitCode = 1;
});
