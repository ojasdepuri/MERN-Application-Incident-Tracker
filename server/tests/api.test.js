const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const request = require("supertest");
process.env.JWT_SECRET = "test-only-signing-secret-that-is-long-enough";
const app = require("../src/app");
const Incident = require("../src/models/Incident");
const User = require("../src/models/User");
const migrateUsers = require("../src/config/migrateUsers");

let mongo;
let api;
const testAccount = {
  username: "test.oncall",
  password: "securepass8",
};

const validIncident = (overrides = {}) => ({
  title: "Payment API latency",
  description: "Requests are responding slowly.",
  service: "payments-api",
  environment: "prod",
  cloudProvider: "AWS",
  severity: "high",
  ...overrides,
});

beforeAll(async () => {
  mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 60000 } });
  await mongoose.connect(mongo.getUri());
  await Incident.init();
  await migrateUsers();
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([Incident.deleteMany({}), User.deleteMany({})]);
  api = request.agent(app);
  await api.post("/api/auth/register").send(testAccount).expect(201);
});

describe("authentication", () => {
  test("registers an account, signs in, and returns the current session", async () => {
    const login = await api
      .post("/api/auth/login")
      .send(testAccount)
      .expect(200);
    expect(login.body.data.user.username).toBe(testAccount.username);
    expect(login.headers["set-cookie"][0]).toContain("HttpOnly");

    const current = await api.get("/api/auth/me").expect(200);
    expect(current.body.data.user.name).toBe(testAccount.username);
    expect(current.body.data.user.username).toBe(testAccount.username);
    expect(current.body.data.user.passwordHash).toBeUndefined();
  });

  test("rejects duplicate and invalid registration and incorrect credentials", async () => {
    await api.post("/api/auth/register").send(testAccount).expect(409);
    const invalid = await request(app)
      .post("/api/auth/register")
      .send({ username: "a", password: "short" })
      .expect(400);
    expect(invalid.body.errors.length).toBeGreaterThan(0);
    await api
      .post("/api/auth/login")
      .send({ username: testAccount.username, password: "wrong-password" })
      .expect(401);
  });

  test("migrates an existing email account to a username", async () => {
    const inserted = await User.collection.insertOne({
      name: "Legacy User",
      email: "legacy.user@example.com",
      passwordHash: "legacy-hash",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await migrateUsers();
    const migrated = await User.collection.findOne({ _id: inserted.insertedId });
    expect(migrated.username).toBe("legacy.user");
    expect(migrated.email).toBe("legacy.user@example.com");
  });

  test("creates the users collection and index for a fresh database", async () => {
    await User.collection.drop();
    const indexesSpy = jest.spyOn(User.collection, "indexes");

    try {
      await migrateUsers();
      expect(indexesSpy).not.toHaveBeenCalled();
    } finally {
      indexesSpy.mockRestore();
    }

    const indexes = await User.collection.indexes();
    expect(indexes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "username_1", key: { username: 1 } }),
      ])
    );
  });

  test("signs out and blocks access to private incident data", async () => {
    await api.post("/api/auth/logout").expect(200);
    await api.get("/api/auth/me").expect(401);
    await api.get("/api/incidents").expect(401);
    await request(app).get("/api/incidents/stats").expect(401);
  });
});

describe("incident API", () => {
  test("creates an incident and adds its initial timeline entry", async () => {
    const response = await api.post("/api/incidents").send(validIncident()).expect(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe("open");
    expect(response.body.data.timeline).toHaveLength(1);
    expect(response.body.data.timeline[0].status).toBe("open");
  });

  test.each([
    [{ title: "Payment API latency", environment: "prod", severity: "high" }, "service"],
    [validIncident({ severity: "urgent" }), "severity"],
    [validIncident({ title: "Tiny" }), "title"],
  ])("rejects an invalid incident payload", async (payload, field) => {
    const response = await api.post("/api/incidents").send(payload).expect(400);
    expect(response.body.success).toBe(false);
    expect(response.body.errors.map((error) => error.field)).toContain(field);
  });

  test("lists incidents using filters, text search, and pagination", async () => {
    await Incident.create([
      validIncident({ title: "Payment gateway timeout" }),
      validIncident({ title: "Authentication outage", service: "auth-service", severity: "critical" }),
      validIncident({ title: "Payment retry errors", environment: "staging" }),
    ]);

    const response = await api
      .get("/api/incidents")
      .query({ service: "payments-api", q: "Payment", page: 1, limit: 1 })
      .expect(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.meta).toEqual({ page: 1, limit: 1, total: 2, pages: 2 });
    expect(response.body.data[0].service).toBe("payments-api");
  });

  test("validates list query parameters", async () => {
    const response = await api
      .get("/api/incidents")
      .query({ page: 0, severity: "urgent" })
      .expect(400);
    expect(response.body.errors.map((error) => error.field)).toEqual(
      expect.arrayContaining(["page", "severity"])
    );
  });

  test("gets an incident and returns clear missing/invalid identifier errors", async () => {
    const incident = await Incident.create(validIncident());
    await api.get(`/api/incidents/${incident.id}`).expect(200);
    const missing = await api
      .get(`/api/incidents/${new mongoose.Types.ObjectId()}`)
      .expect(404);
    expect(missing.body.message).toBe("Incident not found");
    const invalid = await api.get("/api/incidents/not-an-id").expect(400);
    expect(invalid.body.message).toBe("Invalid incident id");
  });

  test("updates an incident and deletes it", async () => {
    const incident = await Incident.create(validIncident());
    const updated = await api
      .patch(`/api/incidents/${incident.id}`)
      .send({ title: "Payment API latency spike" })
      .expect(200);
    expect(updated.body.data.title).toBe("Payment API latency spike");
    await api.delete(`/api/incidents/${incident.id}`).expect(200);
    await api.get(`/api/incidents/${incident.id}`).expect(404);
  });

  test("allows each supported status transition and tracks resolvedAt", async () => {
    const creation = await api.post("/api/incidents").send(validIncident()).expect(201);
    const incident = creation.body.data;
    const incidentId = incident._id;
    await api
      .patch(`/api/incidents/${incidentId}/status`)
      .send({ status: "investigating", note: "On-call is investigating" })
      .expect(200);
    const resolved = await api
      .patch(`/api/incidents/${incidentId}/status`)
      .send({ status: "resolved", note: "Service recovered" })
      .expect(200);
    expect(resolved.body.data.resolvedAt).toBeTruthy();
    expect(resolved.body.data.timeline).toHaveLength(3);

    const reopened = await api
      .patch(`/api/incidents/${incidentId}/status`)
      .send({ status: "investigating", note: "Issue returned" })
      .expect(200);
    expect(reopened.body.data.resolvedAt).toBeNull();
    expect(reopened.body.data.timeline[2].status).toBe("resolved");
    expect(reopened.body.data.timeline[3].status).toBe("investigating");
  });

  test.each([
    ["open", "resolved"],
    ["investigating", "open"],
    ["resolved", "open"],
  ])("rejects status jump %s -> %s", async (from, to) => {
    const incident = await Incident.create(validIncident({ status: from }));
    const response = await api
      .patch(`/api/incidents/${incident.id}/status`)
      .send({ status: to })
      .expect(400);
    expect(response.body.message).toContain(`"${from}" to "${to}"`);
  });

  test("aggregates exact counts, 14 days, and mean time to resolution", async () => {
    const now = new Date();
    const today = new Date(now);
    today.setUTCHours(0, 0, 0, 0);
    const earlier = new Date(today.getTime() - 3 * 24 * 60 * 60 * 1000);
    await Incident.create([
      validIncident({ status: "resolved", severity: "critical", resolvedAt: new Date(today.getTime() + 60 * 60000), createdAt: today, updatedAt: today }),
      validIncident({ status: "resolved", severity: "high", environment: "staging", cloudProvider: "Azure", resolvedAt: new Date(earlier.getTime() + 120 * 60000), createdAt: earlier, updatedAt: earlier }),
      validIncident({ status: "open", severity: "low" }),
    ]);

    const response = await api.get("/api/incidents/stats").expect(200);
    const stats = response.body.data;
    expect(stats.total).toBe(3);
    expect(Object.fromEntries(stats.byStatus.map(({ _id, count }) => [_id, count]))).toEqual({
      resolved: 2,
      open: 1,
    });
    expect(Object.fromEntries(stats.bySeverity.map(({ _id, count }) => [_id, count]))).toEqual({
      critical: 1,
      high: 1,
      low: 1,
    });
    expect(Object.fromEntries(stats.byEnvironment.map(({ _id, count }) => [_id, count]))).toEqual({
      prod: 2,
      staging: 1,
    });
    expect(Object.fromEntries(stats.byService.map(({ _id, count }) => [_id, count]))).toEqual({
      "payments-api": 3,
    });
    expect(Object.fromEntries(stats.byCloudProvider.map(({ _id, count }) => [_id, count]))).toEqual({
      AWS: 2,
      Azure: 1,
    });
    expect(stats.mttrMinutes).toBe(90);
    expect(stats.incidentsPerDay).toHaveLength(14);
    expect(stats.incidentsPerDay.reduce((sum, item) => sum + item.count, 0)).toBe(3);
  });

  test.each([
    ["info", "low"],
    ["warning", "medium"],
    ["error", "high"],
    ["critical", "critical"],
  ])("maps webhook level %s to %s", async (level, severity) => {
    const response = await api
      .post("/api/webhooks/alerts")
      .send({
        source: "monitor",
        alertName: "High latency",
        service: "payments-api",
        environment: "prod",
        region: "us-east-1",
        level,
        message: "Latency exceeded threshold",
      })
      .expect(201);
    expect(response.body.data.severity).toBe(severity);
    expect(response.body.data.timeline[0].status).toBe("open");
  });

  test("returns health status and reports the database connection", async () => {
    const response = await api.get("/api/health").expect(200);
    expect(response.body.status).toBe("ok");
    expect(response.body.db).toBe("connected");
    expect(response.body.uptime).toEqual(expect.any(Number));
  });
});
