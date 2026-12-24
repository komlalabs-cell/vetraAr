/**
 * Vetra Automated Pre-Launch QA Verification
 * Usage: node scripts/qa-verify.mjs [baseUrl]
 */
const base = process.argv[2] || "http://127.0.0.1:3000";

function assert(cond, msg) {
  if (!cond) throw new Error(`FAIL: ${msg}`);
  console.log(`PASS: ${msg}`);
}

async function login(identifier, password) {
  const res = await fetch(`${base}/api/auth/password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier, password }),
  });
  const cookie = res.headers.get("set-cookie")?.split(";")[0] || "";
  return { status: res.status, cookie, data: await res.json() };
}

async function main() {
  // 1. Health & security headers
  const health = await fetch(`${base}/api/health`);
  assert(health.status === 200, "/api/health returns 200");
  assert(Boolean(health.headers.get("content-security-policy")), "CSP header present");
  assert(health.headers.get("x-content-type-options") === "nosniff", "X-Content-Type-Options: nosniff");
  assert(Boolean(health.headers.get("referrer-policy")), "Referrer-Policy present");
  assert(Boolean(health.headers.get("strict-transport-security")), "HSTS header present");

  // 2. Embed SDK served
  const embed = await fetch(`${base}/embed.js`);
  const embedText = await embed.text();
  assert(embed.status === 200 && embedText.includes("camera; microphone"), "/embed.js served with camera permission");

  // 3. Cross-tenant isolation check (Solis owner editing Atelier Kora scene -> 403)
  const solis = await login("owner@solis.demo", "SolisOwner2026!");
  assert(solis.status === 200 && Boolean(solis.cookie), "Solis owner login succeeded");
  const crossTenant = await fetch(`${base}/api/scenes/scene-kora-aw26/items/reorder`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: solis.cookie },
    body: JSON.stringify({ itemIds: ["item-2", "item-1"] }),
  });
  assert(crossTenant.status === 403, "Cross-tenant reorder blocked with HTTP 403");

  // 4. Tampered checkout total ignored + idempotency replay deduplicated
  const idemKey = `qa_idem_${Date.now()}`;
  const checkoutPayload = {
    sceneSlug: "atelier-kora-aw26",
    customerName: "QA Buyer",
    customerPhone: "+919800001234",
    deliveryAddress: "100 QA Street, Bengaluru 560038",
    paymentMethod: "UPI",
    clientTotal: 1,
    items: [{ sku: "AK-EYE-007", size: "One Size", color: "Tortoiseshell", qty: 1 }],
  };
  const order1 = await fetch(`${base}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": idemKey },
    body: JSON.stringify(checkoutPayload),
  });
  const o1Data = await order1.json();
  assert(order1.status === 201, "Order created (201)");
  assert(o1Data.order.totalMinorUnits === 728800, "Server recomputed authoritative total (₹7,288), ignoring clientTotal: 1");

  const order2 = await fetch(`${base}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": idemKey },
    body: JSON.stringify(checkoutPayload),
  });
  const o2Data = await order2.json();
  assert(order2.status === 200 && o2Data.idempotentReplay === true && o2Data.order.id === o1Data.order.id, "Idempotency replay returned original order");

  // 5. Illegal state jump -> 409
  const staff = await login("staff@atelierkora.demo", "VetraStaff2026!");
  const illegalJump = await fetch(`${base}/api/orders/${o1Data.order.id}/transition`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: staff.cookie },
    body: JSON.stringify({ nextStatus: "out_for_delivery" }),
  });
  assert(illegalJump.status === 409, "Illegal transition confirmed -> out_for_delivery rejected with 409");

  // 6. Full valid transition + OTP rejection (422) + OTP match (200)
  await fetch(`${base}/api/orders/${o1Data.order.id}/transition`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: staff.cookie },
    body: JSON.stringify({ nextStatus: "packed" }),
  });
  const assignRes = await fetch(`${base}/api/orders/${o1Data.order.id}/assign`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: staff.cookie },
    body: JSON.stringify({ riderId: "user-rider-1" }),
  });
  const assignData = await assignRes.json();
  const realOtp = assignData.order.sandboxOtpHint;
  assert(assignRes.status === 200 && /^\d{4}$/.test(realOtp), "Rider assigned and 4-digit OTP generated");

  const rider = await login("rider@atelierkora.demo", "VetraRider2026!");
  await fetch(`${base}/api/orders/${o1Data.order.id}/transition`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: rider.cookie },
    body: JSON.stringify({ nextStatus: "out_for_delivery" }),
  });
  const badOtp = await fetch(`${base}/api/orders/${o1Data.order.id}/verify-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: rider.cookie },
    body: JSON.stringify({ otp: realOtp === "0000" ? "9999" : "0000" }),
  });
  assert(badOtp.status === 422, "Wrong delivery OTP rejected with HTTP 422");

  const goodOtp = await fetch(`${base}/api/orders/${o1Data.order.id}/verify-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: rider.cookie },
    body: JSON.stringify({ otp: realOtp }),
  });
  const goodData = await goodOtp.json();
  assert(goodOtp.status === 200 && goodData.order.status === "delivered", "Matching OTP transitioned order to delivered");

  // 7. Magic-byte upload validation rejects disguised text as JPEG
  const fd = new FormData();
  fd.append("file", new Blob(["not-a-real-image-file-bytes-123456"], { type: "image/jpeg" }), "fake.jpg");
  fd.append("kind", "image");
  const badUpload = await fetch(`${base}/api/upload/validate`, {
    method: "POST",
    headers: { Cookie: staff.cookie },
    body: fd,
  });
  assert(badUpload.status === 415, "Disguised non-image rejected by magic-byte validator (415)");

  console.log("\nALL QA CHECKS PASSED.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
