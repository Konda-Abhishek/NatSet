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
  payment.status = "captured";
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

async function submittedProject(price = 120.5) {
  const { id } = (await as(client, "post", "/save", {
    data: { title: "Demo", tasks: [{ title: "One", price }] },
  })).body;
  await as(freelancer, "patch", `/projects/${id}/assign`);
  await move(freelancer, id, "in_progress");
  assert.equal((await move(freelancer, id, "submitted", { text: "Done" })).status, 200);
  return id;
}

const start = (id, user = client) => as(user, "post", `/projects/${id}/tasks/1/payment`);
const confirm = (id, body, user = client) =>
  as(user, "post", `/projects/${id}/tasks/1/payment/confirm`, body);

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

const assertUnpaid = async (id) => {
  const { body } = await as(client, "get", `/projects/${id}`);
  assert.equal(body.tasks[0].status, "submitted");
  assert.ok(body.payouts.every((p) => p.status === "pending"));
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
});

after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
  standIn.close();
});

test("paying approves the task and completes the project", async () => {
  const id = await submittedProject();
  const { order } = (await start(id)).body;
  assert.equal(order.amount, 12050, "in paise");
  assert.equal(order.currency, "INR");
  assert.equal(order.key, "rzp_test_standin");
  await assertUnpaid(id);

  const { status, body } = await confirm(id, payInWindow(order.order_id));
  assert.equal(status, 200);
  assert.equal(body.project.projectStatus, "completed");
  assert.deepEqual(body.project.payouts, [{ taskId: 1, amount: 120.5, status: "paid" }]);
  assert.equal((await as(client, "get", "/projects/stats")).body.paid, 120.5);
});

test("work cannot be approved without paying, except when it is free", async () => {
  const id = await submittedProject();
  assert.equal((await move(client, id, "approved")).status, 402);
  await assertUnpaid(id);
  const free = await submittedProject(0);
  assert.equal((await start(free)).status, 409);
  assert.equal((await move(client, free, "approved")).status, 200);
});

test("a forged, unpaid or borrowed confirmation is refused", async () => {
  const id = await submittedProject();
  const { order } = (await start(id)).body;
  const other = await submittedProject();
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
  await assertUnpaid(id);
});

test("only the project's client can pay", async () => {
  const id = await submittedProject();
  assert.equal((await start(id, otherClient)).status, 403);
  assert.equal((await start(id, freelancer)).status, 403);
  assert.equal((await start(id, null)).status, 401);
  const paid = payInWindow((await start(id)).body.order.order_id);
  assert.equal((await confirm(id, paid, otherClient)).status, 403);
  await assertUnpaid(id);
});

test("trying again reuses the order, and two clicks share one", async () => {
  const id = await submittedProject();
  const [a, b] = await Promise.all([start(id), start(id)]);
  assert.equal(a.body.order.order_id, b.body.order.order_id);
  assert.equal((await start(id)).body.order.order_id, a.body.order.order_id);
});

test("a payment whose confirmation was lost is found, never charged twice", async () => {
  const id = await submittedProject();
  payInWindow((await start(id)).body.order.order_id);
  assert.equal((await move(client, id, "rejected", { note: "No" })).status, 409);
  const again = (await start(id)).body;
  assert.equal(again.order, undefined);
  assert.equal(again.project.projectStatus, "completed");
});

test("a payment that is only authorized gets captured", async () => {
  const id = await submittedProject();
  const { order } = (await start(id)).body;
  const paid = payInWindow(order.order_id, "authorized");
  assert.equal((await confirm(id, paid)).status, 200);
  assert.equal(orders.get(order.order_id).payments[0].status, "captured");
});

test("a failed payment leaves the task unpaid and can be retried", async () => {
  const id = await submittedProject();
  const { order } = (await start(id)).body;
  payInWindow(order.order_id, "failed");
  assert.equal((await start(id)).body.order.order_id, order.order_id);
  await assertUnpaid(id);
  assert.equal((await confirm(id, payInWindow(order.order_id))).status, 200);
});

test("nothing is approved while Razorpay is down", async () => {
  const id = await submittedProject();
  isDown = true;
  assert.equal((await start(id)).status, 502);
  await assertUnpaid(id);
  isDown = false;
  assert.equal((await start(id)).status, 200);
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
