const SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

let loading;

function loadRazorpay() {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.onload = resolve;
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject(new Error("Razorpay could not load. Check your connection or ad blocker."));
    };
    document.head.append(script);
  });
  return loading;
}

// Opens Razorpay's window. Resolves with the signed result, or with null when
// the client closes it without paying.
export async function openCheckout(order) {
  await loadRazorpay();
  return new Promise((resolve) => {
    new window.Razorpay({
      ...order,
      name: "NatSet",
      theme: { color: "#8447f0" },
      handler: resolve,
      modal: { ondismiss: () => resolve(null) },
    }).open();
  });
}
