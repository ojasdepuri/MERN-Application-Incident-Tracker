import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import proxy from "../api/proxy.js";

const originalApiOrigin = process.env.API_ORIGIN;
const originalFetch = globalThis.fetch;

afterEach(() => {
  if (originalApiOrigin === undefined) delete process.env.API_ORIGIN;
  else process.env.API_ORIGIN = originalApiOrigin;
  globalThis.fetch = originalFetch;
});

test("reports a useful error when API_ORIGIN is missing", async () => {
  delete process.env.API_ORIGIN;
  const response = await proxy.fetch(new Request("https://incident.example/api/health"));

  assert.equal(response.status, 500);
  assert.match((await response.json()).message, /API origin is not configured/);
});

test("rejects insecure or path-qualified API origins", async () => {
  process.env.API_ORIGIN = "http://incident-api.onrender.com/api";
  const response = await proxy.fetch(new Request(
    "https://incident.example/api/proxy?__api_path=health"
  ));

  assert.equal(response.status, 500);
  assert.match((await response.json()).message, /HTTPS origin/);
});

test("proxies API paths, query strings, and session cookies", async () => {
  process.env.API_ORIGIN = "https://incident-api.onrender.com";
  let upstreamRequest;
  globalThis.fetch = async (url, options) => {
    upstreamRequest = { url: String(url), options };
    return new Response(JSON.stringify({ success: true, data: { user: null } }), {
      headers: {
        "content-type": "application/json",
        "set-cookie": "session=token; Path=/; HttpOnly; Secure; SameSite=Lax",
      },
    });
  };

  const response = await proxy.fetch(new Request(
    "https://incident.example/api/proxy?__api_path=auth/me&refresh=1",
    { headers: { cookie: "session=existing-token", accept: "application/json" } }
  ));

  assert.equal(upstreamRequest.url, "https://incident-api.onrender.com/api/auth/me?refresh=1");
  assert.equal(upstreamRequest.options.headers.get("cookie"), "session=existing-token");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("set-cookie"), /HttpOnly/);
  assert.deepEqual(await response.json(), { success: true, data: { user: null } });
});

test("forwards JSON request bodies to the API", async () => {
  process.env.API_ORIGIN = "https://incident-api.onrender.com";
  let upstreamRequest;
  globalThis.fetch = async (url, options) => {
    upstreamRequest = { url: String(url), options };
    return Response.json({ success: true });
  };
  const body = { username: "tester", password: "password123" };

  const response = await proxy.fetch(new Request("https://incident.example/api/proxy?__api_path=auth/register", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }));

  assert.equal(upstreamRequest.url, "https://incident-api.onrender.com/api/auth/register");
  assert.equal(upstreamRequest.options.method, "POST");
  assert.deepEqual(
    JSON.parse(new TextDecoder().decode(upstreamRequest.options.body)),
    body
  );
  assert.equal(response.status, 200);
});

test("does not forward Vercel's dynamic route parameter to the API", async () => {
  process.env.API_ORIGIN = "https://incident-api.onrender.com";
  let upstreamUrl;
  globalThis.fetch = async (url) => {
    upstreamUrl = String(url);
    return Response.json({ success: true });
  };

  await proxy.fetch(new Request(
    "https://incident.example/api/proxy?__api_path=incidents&path=incidents&status=open"
  ));

  assert.equal(upstreamUrl, "https://incident-api.onrender.com/api/incidents?status=open");
});

test("uses the original nested API path when Vercel retains the public URL", async () => {
  process.env.API_ORIGIN = "https://incident-api.onrender.com";
  let upstreamUrl;
  globalThis.fetch = async (url) => {
    upstreamUrl = String(url);
    return Response.json({ success: true });
  };

  await proxy.fetch(new Request(
    "https://incident.example/api/auth/register?source=signup"
  ));

  assert.equal(
    upstreamUrl,
    "https://incident-api.onrender.com/api/auth/register?source=signup"
  );
});

test("does not proxy paths outside the API", async () => {
  process.env.API_ORIGIN = "https://incident-api.onrender.com";
  const response = await proxy.fetch(new Request("https://incident.example/not-api"));

  assert.equal(response.status, 404);
});

test("rejects unsafe or missing rewritten API paths", async () => {
  process.env.API_ORIGIN = "https://incident-api.onrender.com";
  const missingPath = await proxy.fetch(new Request("https://incident.example/api/proxy"));
  const unsafePath = await proxy.fetch(new Request(
    "https://incident.example/api/proxy?__api_path=../auth/register"
  ));

  assert.equal(missingPath.status, 404);
  assert.equal(unsafePath.status, 404);
});
