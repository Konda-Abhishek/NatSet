const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const http = require("node:http");
const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const SECRET = "stand-in-secret";
const orders = new Map();
let mongo, app, razorpay, client, otherClient, freelancer;
let isDown = false;
let refundFails = false;
let refunds = 0;

// Stands in for Razorpay's API.
const standIn = http.createServer(async (req, res) => {
  let body = "";
  for await (const chunk of req) body += chunk;
  const reply = (status, data) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  };
  const login = Buffer.from(`rzp_test_standin:${SECRET}`).toString("base64");
  if (req.headers.authorization !== `Basic ${login}`) {
    return reply(401, { error: { description: "Authentication failed" } });
  }
  if (isDown) return reply(500, {});
  if (req.url === "/orders") {
    const order = { id: `order_${orders.size + 1}`, ...JSON.parse(body), payments: [] };
    orders.set(order.id, order);
    return reply(200, order);
  }
  const [, group, id] = req.url.split("/");
  if (group === "orders") return reply(200, { items: orders.get(id).payments });
  const payment = [...orders.values()].flatMap((o) => o.payments).find((p) => p.id === id);
  if (req.url.endsWith("/capture")) payment.status = "captured";
  if (req.url.endsWith("/refund")) {
    if (refundFails) return reply(400, { error: { description: "Not enough balance" } });
    if (payment.status === "refunded") return reply(400, { error: { description: "Already refunded" } });
    payment.status = "refunded";
    refunds += 1;
  }
  reply(200, payment);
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

async function newProject(price = 120.5, isClaimed = true) {
  const { id } = (await as(client, "post", "/save", {
    data: { title: "Demo", tasks: [{ title: "One", price }] },
  })).body;
  if (isClaimed) await as(freelancer, "patch", `/projects/${id}/assign`);
  return id;
}

async function fund(id) {
  const { order } = (await start(id)).body;
  assert.equal((await confirm(id, payInWindow(order.order_id))).status, 200);
  return orders.get(order.order_id).payments[0];
}

async function submittedProject(price) {
  const id = await newProject(price);
  if (price !== 0) await fund(id);
  await move(freelancer, id, "in_progress");
  assert.equal((await move(freelancer, id, "submitted", { text: "Done" })).status, 200);
  return id;
}

const load = async (id) => (await as(client, "get", `/projects/${id}`)).body;
const events = async (id) => (await load(id)).history.map((step) => step.event);
const makeOverdue = (id) =>
  mongoose.models.Task.updateOne(
    { _id: id },
    { "tasks.0.submission.reviewBy": new Date(Date.now() - 1000).toISOString() },
  );

const start = (id, user = client) => as(user, "post", `/projects/${id}/tasks/1/payment`);
const confirm = (id, body, user = client) =>
  as(user, "post", `/projects/${id}/tasks/1/payment/confirm`, body);

const refund = (id, user = client) => as(user, "post", `/projects/${id}/tasks/1/refund`);
const extend = (id, user = client) => as(user, "post", `/projects/${id}/tasks/1/extend`);

// What Razorpay's window does: takes the payment and signs the result.
function payInWindow(orderId, status = "captured") {
  const order = orders.get(orderId);
  const payment = { id: `pay_${orderId}`, status, amount: order.amount, currency: order.currency };
  order.payments.push(payment);
  return {
    razorpay_order_id: orderId,
    razorpay_payment_id: payment.id,
    razorpay_signature: crypto.createHmac("sha256", SECRET).update(`${orderId}|${payment.id}`).digest("hex"),
  };
}

const assertUnfunded = async (id) => {
  const { tasks, payouts } = await load(id);
  assert.equal(tasks[0].status, "not_started");
  assert.ok(payouts.every((p) => p.status === "pending"));
};

before(async () => {
  await new Promise((resolve) => standIn.listen(0, "127.0.0.1", resolve));
  mongo = await MongoMemoryServer.create();
  Object.assign(process.env, {
    MONGO_CONN: mongo.getUri(),
    JWT_SECRET: "test-only-secret",
    RAZORPAY_KEY_ID: "rzp_test_standin",
    RAZORPAY_KEY_SECRET: SECRET,
    RAZORPAY_BASE_URL: `http://127.0.0.1:${standIn.address().port}`,
    PAYMENT_CURRENCY: "INR",
    AI_CHECKS_PER_DAY: "0",
  });
  app = require("../index.js");
  razorpay = require("../razorpay");
  await mongoose.connection.asPromise();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  client = await createUser("client", "client");
  otherClient = await createUser("otherclient", "client");
  freelancer = await createUser("freelancer", "freelancer");
});

beforeEach(() => {
  isDown = false;
  refundFails = false;
  refunds = 0;
});

after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
  standIn.close();
});

test("money is held first and released on approval", async () => {
  const id = await newProject();
  const { order } = (await start(id)).body;
  assert.equal(order.amount, 12050, "in paise");
  assert.equal(order.currency, "INR");
  assert.equal(order.key, "rzp_test_standin");
  assert.equal((await move(freelancer, id, "in_progress")).status, 402, "not funded yet");
  await assertUnfunded(id);

  const { status, body } = await confirm(id, payInWindow(order.order_id));
  assert.equal(status, 200);
  assert.deepEqual(body.project.payouts, [{ taskId: 1, amount: 120.5, status: "held" }]);
  assert.equal(body.project.tasks[0].status, "not_started");
  const paidBefore = (await as(freelancer, "get", "/projects/stats")).body.paid;

  assert.equal((await move(freelancer, id, "in_progress")).status, 200);
  await move(freelancer, id, "submitted", { text: "Done" });
  const approved = (await move(client, id, "approved")).body;
  assert.equal(approved.projectStatus, "completed");
  assert.equal(approved.payouts[0].status, "paid");
  assert.equal((await as(freelancer, "get", "/projects/stats")).body.paid - paidBefore, 120.5);
  assert.deepEqual(await events(id), ["claimed", "funded", "in_progress", "submitted", "approved", "completed"]);
  assert.equal((await start(id)).status, 409);
  assert.equal(refunds, 0);
});

test("a project can be funded before anyone claims it, and free tasks need no money", async () => {
  const id = await newProject(50, false);
  await fund(id);
  assert.equal((await load(id)).payouts[0].status, "held");
  assert.equal((await start(id)).body.order, undefined, "never charged twice");
  const free = await submittedProject(0);
  assert.equal((await start(free)).status, 409);
  assert.equal((await move(client, free, "approved")).status, 200);
});

test("work submitted before money was held can still be paid and approved", async () => {
  const id = await newProject();
  await mongoose.models.Task.updateOne(
    { _id: id },
    { "tasks.0.status": "submitted", "tasks.0.submission": { text: "Done" } },
  );
  assert.equal((await move(client, id, "approved")).status, 402);
  await fund(id);
  assert.ok((await load(id)).tasks[0].submission.reviewBy, "gets a deadline from now");
  assert.equal((await move(client, id, "approved")).body.payouts[0].status, "paid");
});

test("a forged, unpaid or borrowed confirmation is refused", async () => {
  const id = await newProject();
  const { order } = (await start(id)).body;
  const other = await newProject();
  const paidElsewhere = payInWindow((await start(other)).body.order.order_id);
  const signed = {
    razorpay_order_id: order.order_id,
    razorpay_payment_id: "pay_none",
    razorpay_signature: crypto.createHmac("sha256", SECRET).update(`${order.order_id}|pay_none`).digest("hex"),
  };
  assert.equal((await confirm(id, { ...signed, razorpay_signature: "00".repeat(32) })).status, 400);
  assert.equal((await confirm(id, { ...signed, razorpay_signature: "ab" })).status, 400);
  assert.equal((await confirm(id, paidElsewhere)).status, 400);
  assert.equal((await confirm(id, {})).status, 400);
  assert.equal((await confirm(id, signed)).status, 409, "signed, but Razorpay has no payment");
  await assertUnfunded(id);
});

test("only the project's client can pay", async () => {
  const id = await newProject();
  assert.equal((await start(id, otherClient)).status, 403);
  assert.equal((await start(id, freelancer)).status, 403);
  assert.equal((await start(id, null)).status, 401);
  const paid = payInWindow((await start(id)).body.order.order_id);
  assert.equal((await confirm(id, paid, otherClient)).status, 403);
  await assertUnfunded(id);
});

test("trying again reuses the order, and two clicks share one", async () => {
  const id = await newProject();
  const [a, b] = await Promise.all([start(id), start(id)]);
  assert.equal(a.body.order.order_id, b.body.order.order_id);
  assert.equal((await start(id)).body.order.order_id, a.body.order.order_id);
});

test("a payment whose confirmation was lost is found, never charged twice", async () => {
  const id = await newProject();
  payInWindow((await start(id)).body.order.order_id);
  const again = (await start(id)).body;
  assert.equal(again.order, undefined);
  assert.equal(again.project.payouts[0].status, "held");
});

test("a payment that is only authorized gets captured", async () => {
  const id = await newProject();
  const { order } = (await start(id)).body;
  const paid = payInWindow(order.order_id, "authorized");
  assert.equal((await confirm(id, paid)).status, 200);
  assert.equal(orders.get(order.order_id).payments[0].status, "captured");
});

test("a failed payment leaves the task unfunded and can be retried", async () => {
  const id = await newProject();
  const { order } = (await start(id)).body;
  payInWindow(order.order_id, "failed");
  assert.equal((await start(id)).body.order.order_id, order.order_id);
  await assertUnfunded(id);
  assert.equal((await confirm(id, payInWindow(order.order_id))).status, 200);
});

test("nothing is held while Razorpay is down", async () => {
  const id = await newProject();
  isDown = true;
  assert.equal((await start(id)).status, 502);
  await assertUnfunded(id);
  isDown = false;
  assert.equal((await start(id)).status, 200);
});

test("money for a task that hasn't started can be refunded, then paid again", async () => {
  const id = await newProject();
  const payment = await fund(id);
  assert.equal((await refund(id, otherClient)).status, 403);
  assert.equal((await refund(id, freelancer)).status, 403);
  const { status, body } = await refund(id);
  assert.equal(status, 200);
  assert.equal(body.payouts[0].status, "refunded");
  assert.equal(payment.status, "refunded");
  assert.equal((await refund(id)).status, 409);
  assert.equal((await move(freelancer, id, "in_progress")).status, 402);
  const second = await fund(id);
  assert.notEqual(second.id, payment.id);
  assert.equal((await move(freelancer, id, "in_progress")).status, 200);
  assert.equal((await refund(id)).status, 409, "work has started");
  assert.equal(second.status, "captured");
});

test("a failed refund blocks the task and can be tried again", async () => {
  const id = await newProject();
  await fund(id);
  refundFails = true;
  assert.equal((await refund(id)).status, 502);
  assert.equal((await load(id)).payouts[0].status, "refunding");
  assert.equal((await move(freelancer, id, "in_progress")).status, 402);
  assert.equal((await start(id)).status, 409);
  refundFails = false;
  assert.equal((await refund(id)).status, 200);
  assert.equal(refunds, 1);
});

test("a refund whose answer was lost is not sent twice", async () => {
  const id = await newProject();
  const payment = await fund(id);
  payment.status = "refunded";
  await mongoose.models.Payout.updateOne({ projectId: id }, { status: "refunding" });
  assert.equal((await refund(id)).body.payouts[0].status, "refunded");
  assert.equal(refunds, 0);
});

test("a refund and a start at the same moment never both succeed", async () => {
  for (let i = 0; i < 15; i++) {
    const id = await newProject();
    await fund(id);
    const [back, begun] = await Promise.all([refund(id), move(freelancer, id, "in_progress")]);
    assert.ok(!(back.status === 200 && begun.status === 200));
    const { tasks, payouts } = await load(id);
    const expected = tasks[0].status === "in_progress" ? ["held"] : ["held", "refunded"];
    assert.ok(expected.includes(payouts[0].status), `${tasks[0].status} with ${payouts[0].status}`);
  }
});

test("deleting a project gives the money back first", async () => {
  const id = await newProject(80, false);
  const payment = await fund(id);
  refundFails = true;
  assert.equal((await as(client, "delete", `/projects/${id}`)).status, 502);
  assert.equal((await as(client, "get", `/projects/${id}`)).status, 200, "not deleted");
  refundFails = false;
  assert.equal((await as(client, "delete", `/projects/${id}`)).status, 200);
  assert.equal(payment.status, "refunded");

  const lost = await newProject(80, false);
  const paid = payInWindow((await start(lost)).body.order.order_id);
  assert.equal((await as(client, "delete", `/projects/${lost}`)).status, 200);
  assert.equal(orders.get(paid.razorpay_order_id).payments[0].status, "refunded", "unconfirmed payment");
});

test("money stays with the task when the freelancer changes", async () => {
  const id = await newProject();
  await fund(id);
  await move(freelancer, id, "in_progress");
  await as(freelancer, "patch", `/projects/${id}/release`);
  assert.equal((await load(id)).payouts[0].status, "held");
  await as(freelancer, "patch", `/projects/${id}/assign`);
  assert.equal((await move(freelancer, id, "in_progress")).status, 200);
});

test("work is accepted by itself when the review time runs out", async () => {
  const id = await submittedProject();
  const { reviewBy, submittedAt } = (await load(id)).tasks[0].submission;
  assert.equal(Math.round((new Date(reviewBy) - new Date(submittedAt)) / 864e5), 7);
  assert.equal((await load(id)).tasks[0].status, "submitted");
  await makeOverdue(id);
  // Several pages opening at once must release the money once.
  await Promise.all([
    as(freelancer, "get", "/projects/stats"),
    as(freelancer, "get", "/projects/mine"),
    as(client, "get", "/projects"),
    as(client, "get", `/projects/${id}`),
  ]);
  const { projectStatus, payouts } = await load(id);
  assert.equal(projectStatus, "completed");
  assert.equal(payouts[0].status, "paid");
  assert.deepEqual((await events(id)).slice(-3), ["submitted", "auto_approved", "completed"]);
});

test("sending work back stops the clock, but not after it has run out", async () => {
  const id = await submittedProject();
  assert.equal((await move(client, id, "rejected", { note: "Redo" })).status, 200);
  await makeOverdue(id);
  assert.equal((await load(id)).tasks[0].status, "rejected");
  await move(freelancer, id, "in_progress");
  await move(freelancer, id, "submitted", { text: "Better" });
  assert.equal((await load(id)).tasks[0].status, "submitted", "a new deadline");
  await makeOverdue(id);
  assert.equal((await move(client, id, "rejected", { note: "Late" })).status, 409);
  assert.equal((await load(id)).tasks[0].status, "approved");
});

test("a client can take more time once", async () => {
  const id = await submittedProject();
  const before = (await load(id)).tasks[0].submission.reviewBy;
  assert.equal((await extend(id, freelancer)).status, 403);
  assert.equal((await extend(id, otherClient)).status, 403);
  const { body } = await extend(id);
  assert.equal((new Date(body.tasks[0].submission.reviewBy) - new Date(before)) / 864e5, 3);
  assert.equal((await extend(id)).status, 409);
  const overdue = await submittedProject();
  await makeOverdue(overdue);
  assert.equal((await extend(overdue)).status, 409, "too late");
});

test("live keys and half-set keys are refused", () => {
  const load = (keys) => {
    const saved = { ...process.env };
    const path = require.resolve("../config");
    const cached = require.cache[path];
    delete require.cache[path];
    Object.assign(process.env, keys);
    try {
      return require("../config");
    } finally {
      require.cache[path] = cached;
      Object.assign(process.env, saved);
    }
  };
  assert.throws(() => load({ RAZORPAY_KEY_ID: "rzp_live_x" }), /test key/);
  assert.throws(() => load({ RAZORPAY_KEY_SECRET: "" }), /both/);
  assert.equal(razorpay.needsPayment(5), true);
});
