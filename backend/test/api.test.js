const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

let mongo, app, client, otherClient, freelancer, otherFreelancer;
const password = "test-pass-123";

const as = (user, method, path, body) => {
  const req = request(app)[method](path);
  if (user) req.set("Authorization", `Bearer ${user.token}`);
  return body ? req.send(body) : req;
};

async function createUser(name, role) {
  const email = `${name}@example.com`;
  const signup = await as(null, "post", "/auth/signup", { name, email, password, role });
  assert.equal(signup.status, 201);
  const login = await as(null, "post", "/auth/login", { email, password });
  assert.equal(login.status, 200);
  assert.equal(login.body.role, role);
  return { token: login.body.jwtToken, id: login.body._id, email };
}

async function createProject(owner = client, extra = {}) {
  const res = await as(owner, "post", "/save", {
    data: {
      title: "Demo",
      prompt: "Build a demo",
      tasks: [
        { title: "One", price: 100 },
        { title: "Two", price: 50 },
      ],
      ...extra,
    },
  });
  assert.equal(res.status, 200);
  return res.body.id;
}

before(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGO_CONN = mongo.getUri();
  process.env.JWT_SECRET = "test-only-secret";
  app = require("../index.js");
  await mongoose.connection.asPromise();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  client = await createUser("client", "client");
  otherClient = await createUser("otherclient", "client");
  freelancer = await createUser("freelancer", "freelancer");
  otherFreelancer = await createUser("otherfreelancer", "freelancer");
});

after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

test("duplicate signup returns 409 and a wrong password 401", async () => {
  const dup = await as(null, "post", "/auth/signup", {
    name: "client", email: client.email, password, role: "client",
  });
  assert.equal(dup.status, 409);
  const bad = await as(null, "post", "/auth/login", {
    email: client.email, password: "wrong-pass",
  });
  assert.equal(bad.status, 401);
});

test("every project route rejects a missing or bad token", async () => {
  const id = await createProject();
  const routes = [
    ["get", "/projects"],
    ["get", "/projects/available"],
    ["get", `/projects/${id}`],
    ["patch", `/projects/${id}`],
    ["patch", `/projects/${id}/assign`],
    ["post", "/save"],
    ["post", "/chat"],
  ];
  for (const [method, path] of routes) {
    assert.equal((await as(null, method, path)).status, 401, `${method} ${path}`);
    assert.equal((await as({ token: "bad" }, method, path)).status, 401, `${method} ${path}`);
  }
});

test("users cannot read or change someone else's project", async () => {
  const id = await createProject();
  assert.equal((await as(client, "get", `/projects/${id}`)).status, 200);
  assert.equal((await as(otherClient, "get", `/projects/${id}`)).status, 403);
  assert.equal((await as(freelancer, "get", `/projects/${id}`)).status, 200, "open projects are browsable");

  assert.equal((await as(freelancer, "patch", `/projects/${id}/assign`)).status, 200);
  assert.equal((await as(otherFreelancer, "get", `/projects/${id}`)).status, 403);
  const change = { taskId: 1, status: "in_progress" };
  assert.equal((await as(otherFreelancer, "patch", `/projects/${id}`, change)).status, 403);
  assert.equal((await as(otherClient, "patch", `/projects/${id}`, change)).status, 403);
});

test("an unknown project id returns 404", async () => {
  assert.equal((await as(client, "get", "/projects/not-an-id")).status, 404);
  assert.equal((await as(client, "get", `/projects/${new mongoose.Types.ObjectId()}`)).status, 404);
});

test("roles are enforced on listing, saving and claiming", async () => {
  const id = await createProject();
  assert.equal((await as(client, "patch", `/projects/${id}/assign`)).status, 403);
  assert.equal((await as(client, "get", "/projects/available")).status, 403);
  assert.equal((await as(freelancer, "get", "/projects")).status, 403);
  assert.equal((await as(freelancer, "post", "/save", { data: { tasks: [{}] } })).status, 403);
});

test("saving ignores status, ownership and task state sent by the browser", async () => {
  const id = await createProject(client, {
    projectStatus: "completed",
    clientId: otherClient.id,
    freelancerId: freelancer.id,
    tasks: [{ id: 9, title: "One", price: -5, status: "submitted" }],
  });
  const { body } = await as(client, "get", `/projects/${id}`);
  assert.equal(body.projectStatus, "open");
  assert.equal(body.clientId, client.id);
  assert.equal(body.freelancerId, undefined);
  assert.equal(body.tasks[0].id, 1);
  assert.equal(body.tasks[0].status, "not_started");
  assert.equal(body.tasks[0].price, 0);
});

test("two simultaneous claims give one 200 and one 409", async () => {
  for (let i = 0; i < 10; i++) {
    const id = await createProject();
    const users = [freelancer, otherFreelancer];
    const results = await Promise.all(
      users.map((u) => as(u, "patch", `/projects/${id}/assign`, { freelancerId: "someone-else" })),
    );
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
    const winner = users[results.findIndex((r) => r.status === 200)];
    const { body } = await as(client, "get", `/projects/${id}`);
    assert.equal(body.freelancerId, winner.id);
    assert.equal(body.projectStatus, "assigned");
  }
});
