const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const GOOD = { verdict: "missing", covered: "Home page.", missing: "Menu page.", note: "Please add the menu page." };
let mongo, app, client, otherClient, freelancer;
let reply, prompts, hold;

// Stands in for the AI service.
const standIn = http.createServer(async (req, res) => {
  let body = "";
  for await (const chunk of req) body += chunk;
  prompts.push(JSON.parse(body).messages[0].content);
  const answer = reply;
  await hold;
  res.writeHead(answer === null ? 500 : 200, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ choices: [{ message: { content: answer } }] }));
});

const as = (user, method, path, body) => {
  const req = request(app)[method](path);
  if (user) req.set("Authorization", `Bearer ${user.token}`);
  return req.send(body);
};

async function createUser(name, role) {
  const login = { email: `${name}@example.com`, password: "test-pass-123" };
  await as(null, "post", "/auth/signup", { name, role, ...login });
  return { token: (await as(null, "post", "/auth/login", login)).body.jwtToken };
}

const move = (user, id, status, extra) =>
  as(user, "patch", `/projects/${id}`, { taskId: 1, status, ...extra });
const check = (id, user = client) => as(user, "post", `/projects/${id}/tasks/1/check`);
const submission = async (id) =>
  (await as(client, "get", `/projects/${id}`)).body.tasks[0].submission;

async function submittedProject(text = "Home page is done") {
  const { id } = (await as(client, "post", "/save", {
    data: { title: "Demo", tasks: [{ title: "Pages", scope: "Home and menu", price: 5 }] },
  })).body;
  await as(freelancer, "patch", `/projects/${id}/assign`);
  await move(freelancer, id, "in_progress");
  assert.equal((await move(freelancer, id, "submitted", { text })).status, 200);
  return id;
}

const waitFor = async (condition) => {
  for (let i = 0; i < 100; i++) {
    if (await condition()) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.fail("timed out");
};

before(async () => {
  await new Promise((resolve) => standIn.listen(0, "127.0.0.1", resolve));
  mongo = await MongoMemoryServer.create();
  Object.assign(process.env, {
    MONGO_CONN: mongo.getUri(),
    JWT_SECRET: "test-only-secret",
    AI_BASE_URL: `http://127.0.0.1:${standIn.address().port}`,
    AI_API_KEY: "test-key",
    AI_CHECKS_PER_USER: "100",
    AI_CHECKS_PER_DAY: "100",
    RAZORPAY_KEY_ID: "",
    RAZORPAY_KEY_SECRET: "",
  });
  app = require("../index.js");
  await mongoose.connection.asPromise();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  client = await createUser("client", "client");
  otherClient = await createUser("otherclient", "client");
  freelancer = await createUser("freelancer", "freelancer");
});

beforeEach(() => {
  reply = JSON.stringify(GOOD);
  prompts = [];
  hold = undefined;
});

after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
  standIn.close();
});

test("submitted work is checked by itself and still waits for the client", async () => {
  const id = await submittedProject();
  await waitFor(async () => (await submission(id)).check);
  assert.deepEqual((await submission(id)).check, GOOD);
  assert.match(prompts[0], /Home and menu/);
  assert.match(prompts[0], /Home page is done/);
  const { body } = await as(client, "get", `/projects/${id}`);
  assert.equal(body.tasks[0].status, "submitted");
  assert.deepEqual(body.payouts, []);
});

test("submitting never waits for the AI, and a late result is dropped", async () => {
  let release;
  hold = new Promise((resolve) => { release = resolve; });
  const id = await submittedProject();
  await waitFor(() => prompts.length === 1);
  assert.equal((await move(client, id, "rejected", { note: "Not yet" })).status, 200);
  release();
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.equal((await submission(id)).check, undefined);
});

test("when the AI fails the client can run the check again", async () => {
  reply = null;
  const id = await submittedProject();
  await waitFor(() => prompts.length === 1);
  assert.equal((await check(id)).status, 503);
  reply = "Sure, it looks great!";
  assert.equal((await check(id)).status, 503, "a reply without a result");
  reply = `Here you go:\n\`\`\`json\n${JSON.stringify({ ...GOOD, verdict: "Complete", missing: null, extra: 1 })}\n\`\`\``;
  const { status, body } = await check(id);
  assert.equal(status, 200);
  assert.deepEqual(body.tasks[0].submission.check, { ...GOOD, verdict: "complete", missing: "" });
  const asked = prompts.length;
  assert.equal((await check(id)).status, 200);
  assert.equal(prompts.length, asked, "a finished check is not repeated");
});

test("sending work back clears the old check", async () => {
  const id = await submittedProject();
  await waitFor(async () => (await submission(id)).check);
  await move(client, id, "rejected", { note: "Add the menu" });
  await move(freelancer, id, "in_progress");
  reply = JSON.stringify({ ...GOOD, verdict: "complete" });
  await move(freelancer, id, "submitted", { text: "Both pages" });
  await waitFor(async () => (await submission(id)).check?.verdict === "complete");
});

test("only the project's client can ask for a check", async () => {
  const id = await submittedProject();
  assert.equal((await check(id, null)).status, 401);
  assert.equal((await check(id, otherClient)).status, 403);
  assert.equal((await check(id, freelancer)).status, 403);
  await move(client, id, "approved");
  assert.equal((await check(id)).status, 409);
});

test("daily limits stop the checks but never the review", async (t) => {
  const config = require("../config");
  const original = { ...config };
  t.after(() => Object.assign(config, original));
  Object.assign(config, { aiChecksPerDay: 1 });
  const id = await submittedProject();
  assert.equal((await check(id)).status, 429);
  assert.equal(prompts.length, 0);
  assert.equal((await move(client, id, "approved")).status, 200);
});
