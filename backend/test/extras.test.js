const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

let mongo, app, config, client, freelancer, otherFreelancer;
let reply = "[]";
const password = "test-pass-123";

const standIn = http.createServer((req, res) => {
  req.resume();
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ choices: [{ message: { content: reply } }] }));
});

const as = (user, method, path, body) => {
  const req = request(app)[method](path);
  if (user) req.set("Authorization", `Bearer ${user.jwtToken}`);
  return req.send(body);
};

async function createUser(name, role) {
  const email = `${name}@example.com`;
  await as(null, "post", "/auth/signup", { name, email, password, role });
  return (await as(null, "post", "/auth/login", { email, password })).body;
}

async function createProject(owner = client) {
  const res = await as(owner, "post", "/save", {
    data: { title: "Demo", prompt: "Build it", tasks: [{ title: "One", price: 100 }] },
  });
  assert.equal(res.status, 200);
  return res.body.id;
}

const move = (user, id, status, extra) =>
  as(user, "patch", `/projects/${id}`, { taskId: 1, status, ...extra });

async function finishedProject() {
  const id = await createProject();
  await as(freelancer, "patch", `/projects/${id}/assign`);
  await move(freelancer, id, "in_progress");
  await move(freelancer, id, "submitted", { text: "Done" });
  assert.equal((await move(client, id, "approved")).status, 200);
  return id;
}

before(async () => {
  await new Promise((resolve) => standIn.listen(0, "127.0.0.1", resolve));
  mongo = await MongoMemoryServer.create();
  Object.assign(process.env, {
    MONGO_CONN: mongo.getUri(),
    JWT_SECRET: "test-only-secret",
    LOGIN_MAX_ATTEMPTS: "5",
    AI_BASE_URL: `http://127.0.0.1:${standIn.address().port}`,
    AI_API_KEY: "test-key",
    AI_CHECKS_PER_DAY: "0",
    RAZORPAY_KEY_ID: "",
    RAZORPAY_KEY_SECRET: "",
  });
  app = require("../index.js");
  config = require("../config");
  await mongoose.connection.asPromise();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  client = await createUser("client", "client");
  freelancer = await createUser("freelancer", "freelancer");
  otherFreelancer = await createUser("otherfreelancer", "freelancer");
});

after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
  standIn.close();
});

test("a demo opens with sample projects and both sides can be tried", async () => {
  const demo = await as(null, "post", "/auth/demo", { role: "client" });
  assert.equal(demo.status, 201);
  assert.equal(demo.body.demo, true);
  const projects = (await as(demo.body, "get", "/projects")).body;
  assert.deepEqual(
    projects.map((p) => p.projectStatus).sort(),
    ["assigned", "completed", "completed", "open", "open"],
  );
  const stats = (await as(demo.body, "get", "/projects/stats")).body;
  assert.equal(stats.paid, 37000);

  const other = await as(demo.body, "post", "/auth/demo/switch");
  assert.equal(other.body.role, "freelancer");
  assert.equal((await as(other.body, "get", "/projects/mine")).body.length, 3);
  assert.equal((await as(other.body, "get", "/projects/stats")).body.paid, 37000);
  assert.equal((await as(client, "post", "/auth/demo/switch")).status, 403);
});

test("demos and the real site never see each other's projects", async () => {
  const real = await createProject();
  const demo = (await as(null, "post", "/auth/demo", { role: "freelancer" })).body;
  const second = (await as(null, "post", "/auth/demo", { role: "freelancer" })).body;
  const open = (await as(demo, "get", "/projects/available")).body.projects;
  assert.equal(open.length, 2);

  for (const [user, id] of [[demo, real], [freelancer, open[0]._id], [second, open[0]._id]]) {
    assert.equal((await as(user, "get", `/projects/${id}`)).status, 403);
    assert.equal((await as(user, "patch", `/projects/${id}/assign`)).status, 404);
  }
  const listed = (await as(freelancer, "get", "/projects/available")).body.projects;
  assert.ok(listed.every((p) => !p.demo));
  assert.equal((await as(demo, "patch", `/projects/${open[0]._id}/assign`)).status, 200);
});

test("everything made in a demo is set to be deleted", async () => {
  const demo = (await as(null, "post", "/auth/demo", {})).body;
  const id = await createProject(demo);
  const { Task, users, Message, Payout } = mongoose.models;
  const worker = (await as(demo, "post", "/auth/demo/switch")).body;
  await as(worker, "patch", `/projects/${id}/assign`);
  await as(worker, "post", `/projects/${id}/messages`, { text: "Hi" });
  await move(worker, id, "in_progress");
  await move(worker, id, "submitted", { text: "Done" });
  await move(demo, id, "approved");
  for (const doc of [
    await Task.findById(id),
    await Message.findOne({ projectId: id }),
    await Payout.findOne({ projectId: id }),
    await users.findById(demo._id),
  ]) {
    const hours = (doc.expiresAt - Date.now()) / 36e5;
    assert.ok(hours > 23 && hours <= 24.01, `${doc.constructor.modelName}: ${hours}`);
  }
  for (const model of [Task, Message, Payout, users]) {
    const indexes = await model.collection.indexes();
    assert.ok(indexes.some((i) => i.key.expiresAt && i.expireAfterSeconds === 0));
  }
  const kept = await finishedProject();
  assert.ok(!(await Task.findById(kept)).expiresAt);
  assert.ok(!(await Payout.findOne({ projectId: kept })).expiresAt);
});

test("a project remembers its steps once each", async () => {
  const id = await finishedProject();
  await as(client, "patch", `/projects/${id}/rating`, { rating: 5 });
  await as(client, "patch", `/projects/${id}/rating`, { rating: 4 });
  const { history } = (await as(client, "get", `/projects/${id}`)).body;
  assert.deepEqual(
    history.map((step) => step.event),
    ["claimed", "in_progress", "submitted", "approved", "completed", "rated"],
  );
  assert.equal(history[3].amount, 100);
  assert.equal(history[3].task, "One");
});

test("only the two people on a paid task can see its receipt", async () => {
  const id = await finishedProject();
  const path = `/projects/${id}/tasks/1/receipt`;
  const { status, body } = await as(client, "get", path);
  assert.equal(status, 200);
  assert.equal(body.amount, 100);
  assert.equal(body.client, "client");
  assert.equal(body.freelancer, "freelancer");
  assert.equal((await as(freelancer, "get", path)).status, 200);
  assert.equal((await as(otherFreelancer, "get", path)).status, 404);
  assert.equal((await as(null, "get", path)).status, 401);
  const unpaid = await createProject();
  assert.equal((await as(client, "get", `/projects/${unpaid}/tasks/1/receipt`)).status, 404);
  assert.equal((await as(client, "get", `/projects/${id}/tasks/abc/receipt`)).status, 404);
});

test("people can change their name and password", async () => {
  const user = await createUser("changer", "client");
  assert.equal((await as(user, "get", "/auth/me")).body.email, "changer@example.com");
  assert.equal((await as(user, "patch", "/auth/me", { name: "New Name" })).body.name, "New Name");
  assert.equal((await as(user, "patch", "/auth/me", { name: "x" })).status, 400);
  assert.equal((await as(user, "patch", "/auth/me", { name: "Good", role: "freelancer" })).status, 400);

  const change = (currentPassword, newPassword) =>
    as(user, "patch", "/auth/me/password", { currentPassword, newPassword });
  // Not 401, which would log the person out.
  assert.equal((await change("wrong-pass", "brand-new-pass")).status, 400);
  assert.equal((await change(password, "short")).status, 400);
  assert.equal((await change(password, "brand-new-pass")).status, 200);
  const login = (pass) => as(null, "post", "/auth/login", { email: user.email, password: pass });
  assert.equal((await login(password)).status, 401);
  assert.equal((await login("brand-new-pass")).status, 200);
});

test("guessing the current password is blocked", async () => {
  const user = await createUser("guessed", "client");
  const guess = () =>
    as(user, "patch", "/auth/me/password", { currentPassword: "wrong-pass", newPassword: "brand-new-pass" });
  for (let i = 0; i < 5; i++) assert.equal((await guess()).status, 400);
  assert.equal((await guess()).status, 429);
});

test("freelancers can save open projects for later", async () => {
  const id = await createProject();
  await createProject();
  const saved = async (user) =>
    (await as(user, "get", "/projects/available?saved=true")).body.projects;
  assert.equal((await as(client, "put", `/projects/${id}/save`)).status, 403);
  assert.equal((await as(freelancer, "put", `/projects/${id}/save`)).status, 200);
  assert.equal((await as(freelancer, "put", `/projects/${id}/save`)).status, 200);
  assert.deepEqual((await saved(freelancer)).map((p) => [p._id, p.saved]), [[id, true]]);
  assert.deepEqual(await saved(otherFreelancer), []);
  assert.equal((await as(freelancer, "get", `/projects/${id}`)).body.saved, true);
  assert.equal((await as(otherFreelancer, "get", `/projects/${id}`)).body.saved, false);
  await as(freelancer, "delete", `/projects/${id}/save`);
  assert.deepEqual(await saved(freelancer), []);
  const taken = await finishedProject();
  assert.equal((await as(otherFreelancer, "put", `/projects/${taken}/save`)).status, 404);
});

test("the AI asks up to three questions about a goal", async () => {
  const ask = (user = client, goal = "A website") => as(user, "post", "/chat/questions", { goal });
  reply = 'Sure:\n["What is it for?", "Who will use it?", " ", "Any examples?", "One too many?"]';
  assert.deepEqual((await ask()).body.questions, ["What is it for?", "Who will use it?", "Any examples?"]);
  reply = "[]";
  assert.deepEqual((await ask()).body.questions, []);
  reply = "I would rather chat.";
  assert.equal((await ask()).status, 503);
  reply = "[]";
  assert.equal((await ask(client, "")).status, 400);
  assert.equal((await ask(freelancer)).status, 403);
  await ask();
  assert.equal((await ask()).status, 200);
  assert.equal((await ask()).status, 429, "a daily limit of its own");
});

test("demos share half of the daily AI allowance", async (t) => {
  const original = { ...config };
  t.after(() => Object.assign(config, original));
  Object.assign(config, { aiPlansPerDay: 1000, aiPlansPerUser: 1000 });
  const demo = (await as(null, "post", "/auth/demo", {})).body;
  reply = "[]";
  assert.equal((await as(demo, "post", "/chat/questions", { goal: "A" })).status, 200);
  config.aiPlansPerDay = 2;
  assert.equal((await as(demo, "post", "/chat/questions", { goal: "A" })).status, 429);
});

test("stats split payments by month, newest last", async () => {
  const user = await createUser("earner", "freelancer");
  const { Payout } = mongoose.models;
  const now = new Date();
  const monthsAgo = (n) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - n, 1));
  await Payout.insertMany(
    [[0, 10], [0, 5], [2, 20], [7, 99]].map(([ago, amount], i) => ({
      projectId: "p", taskId: 1000 + i, freelancerId: user._id, amount, status: "paid", paidAt: monthsAgo(ago),
    })),
  );
  const { months, paid } = (await as(user, "get", "/projects/stats")).body;
  assert.equal(paid, 134);
  assert.deepEqual(months.map((m) => m.amount), [0, 0, 0, 20, 0, 15]);
  assert.equal(months[5].month, now.toISOString().slice(0, 7));
});

test("one address cannot open demos endlessly", async () => {
  let status;
  for (let i = 0; i < 11 && status !== 429; i++) {
    status = (await as(null, "post", "/auth/demo", {})).status;
  }
  assert.equal(status, 429);
});
