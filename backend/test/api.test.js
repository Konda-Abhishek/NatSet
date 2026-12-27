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
  process.env.LOGIN_MAX_ATTEMPTS = "5";
  process.env.PAGE_SIZE = "2";
  process.env.AI_CHECKS_PER_DAY = "0";
  process.env.RAZORPAY_KEY_ID = "";
  process.env.RAZORPAY_KEY_SECRET = "";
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
    ["get", "/projects/mine"],
    ["get", "/projects/stats"],
    ["delete", `/projects/${id}`],
    ["patch", `/projects/${id}/release`],
    ["get", `/projects/${id}/reviews`],
    ["put", `/projects/${id}/reviews`],
    ["get", `/projects/${id}/messages`],
    ["post", `/projects/${id}/messages`],
    ["get", `/auth/users/${client.id}`],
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
    tasks: [{ id: 9, title: "One", price: 5, status: "submitted" }],
  });
  const { body } = await as(client, "get", `/projects/${id}`);
  assert.equal(body.projectStatus, "open");
  assert.equal(body.clientId, client.id);
  assert.equal(body.freelancerId, undefined);
  assert.equal(body.tasks[0].id, 1);
  assert.equal(body.tasks[0].status, "not_started");
  assert.equal(body.tasks[0].price, 5);
  const bad = { title: "Bad", tasks: [{ title: "One", price: -5 }] };
  assert.equal((await as(client, "post", "/save", { data: bad })).status, 400);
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

const move = (user, id, status, extra = {}) =>
  as(user, "patch", `/projects/${id}`, { taskId: 1, status, ...extra });

async function claimedProject() {
  const id = await createProject();
  assert.equal((await as(freelancer, "patch", `/projects/${id}/assign`)).status, 200);
  return id;
}

test("only the freelancer submits and only the client approves or rejects", async () => {
  const id = await claimedProject();
  assert.equal((await move(client, id, "in_progress")).status, 403);
  assert.equal((await move(freelancer, id, "in_progress")).status, 200);
  assert.equal((await move(client, id, "submitted", { text: "x" })).status, 403);
  assert.equal((await move(freelancer, id, "submitted", { text: "x" })).status, 200);
  assert.equal((await move(freelancer, id, "approved")).status, 403);
  assert.equal((await move(freelancer, id, "rejected", { note: "x" })).status, 403);
  assert.equal((await move(client, id, "approved")).status, 200);
});

test("steps cannot be skipped and bad input is refused", async () => {
  const id = await claimedProject();
  assert.equal((await move(client, id, "approved")).status, 409);
  assert.equal((await move(freelancer, id, "submitted", { text: "x" })).status, 409);
  assert.equal((await move(freelancer, id, "completed")).status, 400);
  assert.equal((await move(freelancer, id, "in_progress", { taskId: 99 })).status, 404);
  await move(freelancer, id, "in_progress");
  assert.equal((await move(freelancer, id, "submitted")).status, 400);
  assert.equal((await move(freelancer, id, "submitted", { link: "javascript:alert(1)" })).status, 400);
  await move(freelancer, id, "submitted", { link: "https://example.com/work" });
  assert.equal((await move(client, id, "rejected")).status, 400);
});

test("a rejected task goes back to the freelancer with the client's note", async () => {
  const id = await claimedProject();
  await move(freelancer, id, "in_progress");
  await move(freelancer, id, "submitted", { text: "First try", link: "https://example.com/1" });
  const rejected = await move(client, id, "rejected", { note: "Add a logo" });
  assert.equal(rejected.body.tasks[0].submission.note, "Add a logo");
  assert.equal(rejected.body.tasks[0].submission.text, "First try");
  assert.deepEqual(rejected.body.payouts, []);
  const resumed = await move(freelancer, id, "in_progress");
  assert.equal(resumed.body.tasks[0].submission.note, "Add a logo");
  assert.equal((await move(freelancer, id, "submitted", { text: "Second try" })).status, 200);
});

test("approving pays exactly once, even when clicked twice", async () => {
  const id = await claimedProject();
  await move(freelancer, id, "in_progress");
  await move(freelancer, id, "submitted", { text: "Done" });
  const results = await Promise.all([move(client, id, "approved"), move(client, id, "approved")]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);

  const half = (await as(client, "get", `/projects/${id}`)).body;
  assert.deepEqual(half.payouts, [{ taskId: 1, amount: 100, status: "paid" }]);
  assert.equal(half.projectStatus, "assigned");

  await move(freelancer, id, "in_progress", { taskId: 2 });
  await move(freelancer, id, "submitted", { taskId: 2, text: "Done" });
  const done = (await move(client, id, "approved", { taskId: 2 })).body;
  assert.equal(done.projectStatus, "completed");
  assert.equal(done.payouts.reduce((sum, p) => sum + p.amount, 0), 150);
});

test("a freelancer's own list holds only projects they claimed", async () => {
  const id = await claimedProject();
  const mine = await as(freelancer, "get", "/projects/mine");
  assert.ok(mine.body.some((p) => p._id === id));
  assert.ok(mine.body.every((p) => p.freelancerId === freelancer.id));
  const others = await as(otherFreelancer, "get", "/projects/mine");
  assert.ok(!others.body.some((p) => p._id === id));
  assert.equal((await as(client, "get", "/projects/mine")).status, 403);
});

test("task generation returns 503 when Ollama is down", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    throw new Error("connection refused");
  });
  const res = await as(client, "post", "/chat", {
    goal: "Build a site",
    budget: 100,
  });
  assert.equal(res.status, 503);
  assert.equal(res.body.data, undefined);
});

const aiReply = (count) =>
  "Project Title: Bakery Site\n\n" +
  Array.from({ length: count }, (_, i) =>
    `${i + 1}. Task ${i + 1}\nSummary: Do ${i + 1}\nPrice: ${i + 1}`,
  ).join("\n\n");

const mockOllama = (t, content) =>
  t.mock.method(globalThis, "fetch", async () => Response.json({ choices: [{ message: { content } }] }));

test("task generation honours the task count and spends the exact budget", async (t) => {
  const ollama = mockOllama(t, aiReply(3));
  const res = await as(client, "post", "/chat", { goal: "Bakery", budget: 100, taskCount: 3 });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.title, "Bakery Site");
  assert.equal(res.body.data.tasks.length, 3);
  assert.equal(res.body.data.tasks.reduce((sum, task) => sum + task.price, 0), 100);
  const sent = JSON.parse(ollama.mock.calls[0].arguments[1].body);
  assert.match(sent.messages[0].content, /exactly 3 freelancer-ready/);
});

test("task generation never invents tasks and checks its input", async (t) => {
  mockOllama(t, "Sorry, I cannot help with that.");
  assert.equal((await as(client, "post", "/chat", { goal: "x", budget: 100 })).status, 502);
  assert.equal((await as(client, "post", "/chat", { goal: "x", budget: 0 })).status, 400);
  assert.equal((await as(client, "post", "/chat", { goal: "x", budget: 9, taskCount: 999 })).status, 400);
});

const finishTask = async (user, id, taskId) => {
  await move(user, id, "in_progress", { taskId });
  await move(user, id, "submitted", { taskId, text: "Done" });
  assert.equal((await move(client, id, "approved", { taskId })).status, 200);
};

test("a due date is stored and a malformed one refused", async () => {
  const id = await createProject(client, { dueDate: "2030-01-31" });
  assert.equal((await as(client, "get", `/projects/${id}`)).body.dueDate, "2030-01-31");
  for (const dueDate of ["soon", "2030-02-31", "31/01/2030"]) {
    const data = { title: "x", tasks: [{ title: "a", price: 1 }], dueDate };
    assert.equal((await as(client, "post", "/save", { data })).status, 400, dueDate);
  }
});

test("only the owner can delete, and only while unclaimed", async () => {
  const id = await createProject();
  assert.equal((await as(otherClient, "delete", `/projects/${id}`)).status, 403);
  assert.equal((await as(client, "delete", `/projects/${id}`)).status, 200);
  assert.equal((await as(client, "get", `/projects/${id}`)).status, 404);
  assert.equal((await as(client, "delete", `/projects/${await claimedProject()}`)).status, 409);
});

test("releasing keeps paid work and pays the next freelancer for the rest", async () => {
  const id = await claimedProject();
  await finishTask(freelancer, id, 1);
  await move(freelancer, id, "in_progress", { taskId: 2 });
  await move(freelancer, id, "submitted", { taskId: 2, text: "Half done" });
  assert.equal((await as(otherFreelancer, "patch", `/projects/${id}/release`)).status, 403);
  assert.equal((await as(client, "patch", `/projects/${id}/release`)).status, 409, "review first");
  assert.equal((await as(freelancer, "patch", `/projects/${id}/release`)).status, 200);

  const open = (await as(client, "get", `/projects/${id}`)).body;
  assert.equal(open.projectStatus, "open");
  assert.equal(open.freelancerId, undefined);
  assert.deepEqual(open.tasks.map((task) => task.status), ["approved", "not_started"]);
  assert.equal(open.tasks[1].submission?.text, undefined);
  assert.equal((await as(client, "delete", `/projects/${id}`)).status, 409, "has paid work");

  const earned = async (user) => (await as(user, "get", "/projects/stats")).body.paid;
  const before = [await earned(freelancer), await earned(otherFreelancer)];
  await as(otherFreelancer, "patch", `/projects/${id}/assign`);
  await finishTask(otherFreelancer, id, 2);
  assert.deepEqual([await earned(freelancer), await earned(otherFreelancer)], [before[0], before[1] + 50]);
  assert.equal((await as(client, "get", `/projects/${id}`)).body.projectStatus, "completed");
});

test("capital letters in an email don't make a second account", async () => {
  const password = "test-pass-123";
  const signUp = (email) =>
    as(null, "post", "/auth/signup", { name: "Capital", email, password, role: "client" });
  const logIn = (email, pass = password) =>
    as(null, "post", "/auth/login", { email, password: pass });

  assert.equal((await signUp("Capital@Example.com")).status, 201);
  assert.equal((await signUp("capital@example.com")).status, 409);
  assert.equal((await signUp("CAPITAL@example.com")).status, 409);
  for (const email of ["capital@example.com", "Capital@Example.com"]) {
    const { status, body } = await logIn(email);
    assert.equal(status, 200, email);
    assert.equal(body.email, "capital@example.com");
  }
  assert.equal((await logIn("capital@example.com", "wrong-pass-123")).status, 401);
});

test("accounts saved with capitals before still work, even two that clash", async () => {
  const users = mongoose.connection.collection("users");
  const add = async (email, name) => {
    await as(null, "post", "/auth/signup", {
      name, email: `${name}@example.com`, password: `pass-${name}`, role: "client",
    });
    await users.updateOne({ email: `${name}@example.com` }, { $set: { email } });
  };
  const logIn = (email, name) =>
    as(null, "post", "/auth/login", { email, password: `pass-${name}` });

  await add("Older@Example.com", "olderone");
  assert.equal((await logIn("Older@Example.com", "olderone")).status, 200);
  assert.equal((await logIn("older@example.com", "olderone")).status, 200);

  await add("older@example.com", "oldertwo");
  assert.equal((await logIn("Older@Example.com", "olderone")).body.name, "olderone");
  assert.equal((await logIn("older@example.com", "oldertwo")).body.name, "oldertwo");
});

test("ratings need a finished project and feed the freelancer's average", async () => {
  const ids = [];
  for (const rating of [5, 4]) {
    const id = await createProject();
    await as(otherFreelancer, "patch", `/projects/${id}/assign`);
    assert.equal((await as(client, "put", `/projects/${id}/reviews`, { rating })).status, 409);
    await finishTask(otherFreelancer, id, 1);
    await finishTask(otherFreelancer, id, 2);
    assert.equal((await as(client, "put", `/projects/${id}/reviews`, { rating })).status, 200);
    assert.equal((await as(otherFreelancer, "put", `/projects/${id}/reviews`, { rating: 5 })).status, 200);
    ids.push(id);
  }
  assert.equal((await as(otherClient, "put", `/projects/${ids[0]}/reviews`, { rating: 1 })).status, 403);
  assert.equal((await as(client, "put", `/projects/${ids[0]}/reviews`, { rating: 6 })).status, 400);
  const { body } = await as(client, "get", `/auth/users/${otherFreelancer.id}`);
  assert.equal(body.rating, 4.5);
  assert.equal(body.ratingCount, 2);
});

test("messages stay between the client and the current freelancer", async () => {
  const id = await createProject();
  const path = `/projects/${id}/messages`;
  assert.equal((await as(client, "post", path, { text: "Hi" })).status, 409, "nobody to talk to");
  await as(freelancer, "patch", `/projects/${id}/assign`);
  assert.equal((await as(client, "post", path, { text: "Hi" })).status, 201);
  assert.equal((await as(freelancer, "post", path, { text: "Hello" })).status, 201);
  assert.equal((await as(freelancer, "post", path, { text: "  " })).status, 400);
  assert.equal((await as(otherFreelancer, "get", path)).status, 403);
  assert.deepEqual((await as(client, "get", path)).body.map((m) => m.text), ["Hi", "Hello"]);

  await as(freelancer, "patch", `/projects/${id}/release`);
  await as(otherFreelancer, "patch", `/projects/${id}/assign`);
  assert.deepEqual((await as(otherFreelancer, "get", path)).body, [], "old thread stays private");
});

test("stats count only the user's own projects", async () => {
  const empty = await createUser("freshclient", "client");
  await createProject(empty);
  const { months, rating, ratingCount, ...stats } = (await as(empty, "get", "/projects/stats")).body;
  assert.ok(months.every((m) => m.amount === 0));
  assert.equal(rating, null);
  assert.equal(ratingCount, 0);
  assert.deepEqual(stats, {
    open: 1, active: 0, completed: 0, awaitingReview: 0, paid: 0,
  });
});

test("signup needs a password of at least 8 characters", async () => {
  const short = { name: "shorty", email: "shorty@example.com", password: "1234567", role: "client" };
  assert.equal((await as(null, "post", "/auth/signup", short)).status, 400);
});

test("login does not reveal which emails exist", async () => {
  const login = (email) => as(null, "post", "/auth/login", { email, password: "wrong-pass" });
  const [known, unknown] = [await login(otherClient.email), await login("nobody@example.com")];
  assert.equal(known.status, 401);
  assert.equal(unknown.status, 401);
  assert.equal(known.body.message, unknown.body.message);
});

test("repeated wrong passwords are blocked, even in parallel", async () => {
  const user = await createUser("guessme", "client");
  const guess = (pass) => as(null, "post", "/auth/login", { email: user.email, password: pass });
  const results = await Promise.all(Array.from({ length: 8 }, () => guess("wrong-pass")));
  const statuses = results.map((r) => r.status);
  assert.equal(statuses.filter((s) => s === 401).length, 5);
  assert.equal(statuses.filter((s) => s === 429).length, 3);
  const blocked = await guess(password);
  assert.equal(blocked.status, 429, "the right password waits too");
  assert.ok(Number(blocked.headers["retry-after"]) > 0);
  assert.equal(
    (await as(null, "post", "/auth/login", { email: freelancer.email, password })).status,
    200,
    "other accounts still work",
  );
});

test("a successful login clears earlier mistakes", async () => {
  const user = await createUser("clumsy", "client");
  const attempt = (pass) => as(null, "post", "/auth/login", { email: user.email, password: pass });
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < 4; i++) assert.equal((await attempt("wrong-pass")).status, 401);
    assert.equal((await attempt(password)).status, 200);
  }
});

test("freelancers can search, filter, sort and page open projects", async () => {
  const make = (title, price, dueDate = "") =>
    createProject(client, { title: `zebra ${title}`, dueDate, tasks: [{ title: "Only", price }] });
  await make("cheap (v1.0)", 10, "2030-05-01");
  await make("mid", 50);
  const priciest = await make("pricey", 90, "2030-01-01");

  const search = async (query) => {
    const res = await as(freelancer, "get", `/projects/available?${new URLSearchParams(query)}`);
    assert.equal(res.status, 200);
    return res.body;
  };
  const titles = (body) => body.projects.map((p) => p.title.replace("zebra ", ""));

  const first = await search({ q: "ZEBRA" });
  assert.deepEqual(titles(first), ["pricey", "mid"]);
  assert.deepEqual([first.total, first.totalTasks, first.pages], [3, 3, 2]);
  assert.deepEqual(titles(await search({ q: "zebra", page: 2 })), ["cheap (v1.0)"]);
  assert.deepEqual(titles(await search({ q: "zebra", sort: "highest" })), ["pricey", "mid"]);
  assert.deepEqual(titles(await search({ q: "zebra", sort: "due" })), ["pricey", "cheap (v1.0)"]);
  assert.deepEqual(titles(await search({ q: "zebra", min: 20, max: 60 })), ["mid"]);
  assert.deepEqual(titles(await search({ q: "(v1.0)" })), ["cheap (v1.0)"], "symbols are plain text");
  assert.equal((await search({ q: "zebra.*" })).total, 0);
  assert.equal(first.projects[0].aiResponse, undefined);

  await as(freelancer, "patch", `/projects/${priciest}/assign`);
  assert.equal((await search({ q: "zebra" })).total, 2, "claimed projects disappear");
  assert.equal((await as(freelancer, "get", "/projects/available?sort=bogus")).status, 400);
});

test("the AI reply is understood when the model adds markdown and price ranges", () => {
  const { parseAIResponse } = require("../taskGenerator");
  const reply = `**Project Title:** Bakery Site

### **1. Design the homepage**
**Summary:** A design.
**Scope:** One page.
**Price:** $1,000.00

### **2. Build it**
**Summary:** A build.
**Price:** 3000 - 4000`;
  const plan = parseAIResponse(reply, "Bakery", 400, 5);
  assert.equal(plan.title, "Bakery Site");
  assert.deepEqual(plan.tasks.map((task) => [task.title, task.summary, task.price]), [
    ["Design the homepage", "A design.", 100],
    ["Build it", "A build.", 300],
  ]);
});

test("a hosted AI service gets the key and stays inside the daily limits", async (t) => {
  const config = require("../config");
  const original = { ...config };
  t.after(() => Object.assign(config, original));
  Object.assign(config, {
    aiApiKey: "test-key", aiBaseUrl: "https://ai.example/v1", aiPlansPerUser: 2, aiPlansPerDay: 3,
  });
  const ai = mockOllama(t, aiReply(5));
  const ask = async (user) => (await as(user, "post", "/chat", { goal: "x", budget: 50 })).status;

  assert.equal((await as(client, "post", "/chat", { goal: "x", budget: 0 })).status, 400);
  assert.deepEqual([await ask(client), await ask(client), await ask(client)], [200, 200, 429]);
  assert.deepEqual([await ask(otherClient), await ask(otherClient)], [200, 429], "site-wide limit");
  assert.equal(ai.mock.callCount(), 3, "blocked requests never reach the service");

  const [url, options] = ai.mock.calls[0].arguments;
  assert.equal(url, "https://ai.example/v1/chat/completions");
  assert.equal(options.headers.Authorization, "Bearer test-key");
});
