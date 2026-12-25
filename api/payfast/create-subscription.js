const crypto = require("crypto");

// Plan names and monthly prices (rand) come from the database, so changing a price in the admin dashboard
// changes what PayFast charges new subscribers.
const { getPlan } = require("../_lib/plans");

// PayFast requires the signature to be built in this exact order.
// The passphrase is NOT in this list: it is always appended last.
const FIELD_ORDER = [
  "merchant_id", "merchant_key", "return_url", "cancel_url", "notify_url",
  "notify_method", "name_first", "name_last", "email_address", "cell_number",
  "m_payment_id", "amount", "item_name", "item_description",
  "custom_int1", "custom_int2", "custom_int3", "custom_int4", "custom_int5",
  "custom_str1", "custom_str2", "custom_str3", "custom_str4", "custom_str5",
  "email_confirmation", "confirmation_address", "currency", "payment_method",
  "subscription_type", "billing_date", "recurring_amount", "frequency", "cycles",
  "subscription_notify_email", "subscription_notify_webhook", "subscription_notify_buyer"
];

// Matches PHP's urlencode(): uppercase hex, spaces as "+", and ! ' ( ) * ~ encoded.
function phpUrlEncode(value) {
  return encodeURIComponent(String(value).trim())
    .replace(/[!'()*~]/g, char => "%" + char.charCodeAt(0).toString(16).toUpperCase())
    .replace(/%20/g, "+");
}

function orderFields(fields) {
  const ordered = {};
  for (const key of FIELD_ORDER) {
    const value = fields[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      ordered[key] = String(value).trim();
    }
  }
  return ordered;
}

function createSignature(orderedFields, passphrase) {
  const parts = Object.entries(orderedFields).map(
    ([key, value]) => `${key}=${phpUrlEncode(value)}`
  );
  if (passphrase) parts.push(`passphrase=${phpUrlEncode(passphrase)}`);
  return crypto.createHash("md5").update(parts.join("&")).digest("hex");
}

async function handle(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const merchantId = process.env.PAYFAST_MERCHANT_ID;
  const merchantKey = process.env.PAYFAST_MERCHANT_KEY;
  const passphrase = process.env.PAYFAST_PASSPHRASE;
  const sandbox = process.env.PAYFAST_SANDBOX === "true";

  if (!merchantId || !merchantKey || !passphrase) {
    const missing = [
      !merchantId && "PAYFAST_MERCHANT_ID",
      !merchantKey && "PAYFAST_MERCHANT_KEY",
      !passphrase && "PAYFAST_PASSPHRASE"
    ].filter(Boolean).join(", ");
    console.error("PayFast variables missing on this deployment:", missing);
    return res.status(500).json({
      error: "Payments are not available right now. Please message Blessing on WhatsApp and we'll sort it out."
    });
  }

  const { planId, name, email, site } = req.body || {};
  let plan = null;
  try {
    plan = await getPlan(planId, { publishedOnly: true });
  } catch (error) {
    console.error("Plan lookup failed:", error.message);
    return res.status(503).json({ error: "Plans are temporarily unavailable. Please try again in a moment." });
  }

  if (!plan || typeof name !== "string" || !name.trim() ||
      typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ error: "Please provide a valid plan, name and email address." });
  }

  // The address this request actually arrived on. It is the final address (a request that reached this
  // function was not redirected), so PayFast's notification goes straight to a working address.
  // SITE_URL is no longer used here, because if it points at an address that redirects, PayFast's
  // notifications can be lost.
  const originUrl = `https://${req.headers.host}`;
  const siteUrl = originUrl;

  const cleanName = name.trim().slice(0, 100);
  const nameParts = cleanName.split(/\s+/);
  const firstName = nameParts.shift();
  const lastName = nameParts.join(" ").slice(0, 100);

  const rawFields = {
    merchant_id: merchantId,
    merchant_key: merchantKey,
    return_url: `${originUrl}/?payment=return`,
    cancel_url: `${originUrl}/?payment=cancel`,
    notify_url: `${siteUrl}/api/payfast/itn`,
    name_first: firstName,
    name_last: lastName,
    email_address: email.trim().slice(0, 100),
    m_payment_id: `${planId}-${Date.now()}`,
    amount: plan.amount.toFixed(2),
    item_name: `BlessingDevs ${plan.name} monthly subscription`,
    custom_str1: typeof site === "string" ? site.trim().slice(0, 255) : "",
    subscription_type: "1",
    recurring_amount: plan.amount.toFixed(2),
    frequency: "3",
    cycles: "0"
  };

  console.log("PayFast subscription started", { plan: planId, amount: plan.amount, mode: sandbox ? "sandbox" : "live", notify: rawFields.notify_url });

  const fields = orderFields(rawFields);
  const signature = createSignature(fields, passphrase);
  const submittedFields = { ...fields, signature };

  const paymentUrl = sandbox
    ? "https://sandbox.payfast.co.za/eng/process"
    : "https://www.payfast.co.za/eng/process";

  return res.status(200).json({ paymentUrl, fields: submittedFields });
}

module.exports = async (req, res) => {
  try {
    return await handle(req, res);
  } catch (error) {
    // Always answer with a readable message (and log the real reason in Vercel > Logs).
    console.error("create-subscription crashed:", (error && error.stack) || error);
    return res.status(500).json({
      error: "Payment could not be started. Please try again, or message Blessing on WhatsApp for help."
    });
  }
};
