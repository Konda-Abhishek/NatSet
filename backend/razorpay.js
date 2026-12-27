const crypto = require("crypto");
const config = require("./config");

// Razorpay counts in the smallest unit (paise) and takes at least one rupee.
const toUnits = (amount) => Math.round(amount * 100);
const MIN_AMOUNT = 1;

const needsPayment = (amount) =>
  Boolean(config.razorpayKeyId) && amount >= MIN_AMOUNT;

const call = async (path, body) => {
  const login = Buffer.from(
    `${config.razorpayKeyId}:${config.razorpayKeySecret}`,
  ).toString("base64");
  const response = await fetch(`${config.razorpayBaseUrl}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Basic ${login}`,
      "Content-Type": "application/json",
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      data.error?.description || `Razorpay returned ${response.status}`,
    );
  }
  return data;
};

const createOrder = (amount, receipt) =>
  call("/orders", {
    amount: toUnits(amount),
    currency: config.paymentCurrency,
    receipt,
  });

// The order's successful payment, or undefined. Asking Razorpay itself also
// finds payments whose confirmation never reached us.
const findPayment = async (orderId) => {
  const list = async () => (await call(`/orders/${orderId}/payments`)).items;
  const captured = (payments) => payments.find((p) => p.status === "captured");

  const payments = await list();
  const waiting = payments.find((p) => p.status === "authorized");
  if (captured(payments) || !waiting) return captured(payments);
  try {
    const { amount, currency } = waiting;
    return await call(`/payments/${waiting.id}/capture`, { amount, currency });
  } catch (err) {
    // Razorpay may have captured it by itself in the meantime.
    const payment = captured(await list());
    if (!payment) throw err;
    return payment;
  }
};

// Refunds a payment in full. Safe to repeat: it looks before and after.
const refund = async (paymentId) => {
  const isRefunded = async () => {
    const { status, amount, amount_refunded } = await call(`/payments/${paymentId}`);
    return status === "refunded" || (amount > 0 && amount_refunded >= amount);
  };
  if (await isRefunded()) return;
  try {
    await call(`/payments/${paymentId}/refund`, {});
  } catch (err) {
    if (!(await isRefunded())) throw err;
  }
};

const isSignatureValid = (orderId, paymentId, signature) => {
  const expected = crypto
    .createHmac("sha256", config.razorpayKeySecret)
    .update(`${orderId}|${paymentId}`)
    .digest();
  const given = Buffer.from(signature, "hex");
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
};

module.exports = { needsPayment, toUnits, createOrder, findPayment, refund, isSignatureValid };
