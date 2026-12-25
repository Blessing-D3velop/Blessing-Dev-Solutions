// Private endpoint used by the "Payment check" tab in admin.html.
// Reports whether payments are set up correctly. It never shows secret values.
const { requireAdmin } = require("../_lib/adminAuth");
const { getPlan, DEFAULT_PLANS, USE_DATABASE } = require("../_lib/plans");

module.exports = async (req, res) => {
  if (!(await requireAdmin(req, res))) return;

  const checks = [];
  const add = (name, status, detail) => checks.push({ name, status, detail });
  const has = n => !!(process.env[n] && String(process.env[n]).trim());

  for (const name of ["PAYFAST_MERCHANT_ID", "PAYFAST_MERCHANT_KEY", "PAYFAST_PASSPHRASE"]) {
    add(name, has(name) ? "ok" : "fail", has(name) ? "Set on this deployment." : "MISSING on this deployment. Add it in Vercel > Settings > Environment Variables (Production) and redeploy.");
  }

  const sandbox = process.env.PAYFAST_SANDBOX === "true";
  add("Payment mode", sandbox ? "warn" : "ok", sandbox
    ? "SANDBOX (test mode). No real money is taken. Set PAYFAST_SANDBOX to false for real customers."
    : "LIVE. Real payments are taken.");

  for (const id of Object.keys(DEFAULT_PLANS)) {
    try {
      const plan = await getPlan(id, { publishedOnly: true });
      add(`Plan "${id}"`, plan ? "ok" : "fail", plan ? `${plan.name}: R${plan.amount} per month (${USE_DATABASE ? "from the database" : "from api/_lib/plans.js"})` : "Not found or hidden.");
    } catch (error) {
      add(`Plan "${id}"`, "fail", `Could not be loaded: ${error.message}`);
    }
  }

  const here = `https://${req.headers.host}`;

  async function probe(base) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const response = await fetch(`${base}/api/payfast/itn`, { method: "GET", redirect: "manual", signal: controller.signal });
      return response.status;
    } finally {
      clearTimeout(timer);
    }
  }

  // 1. The address customers use. Payment notifications from PayFast are sent here.
  try {
    const status = await probe(here);
    if (status === 405) add("PayFast notification address", "ok", `${here}/api/payfast/itn is reachable from the internet.`);
    else if (status === 401 || status === 403) add("PayFast notification address", "fail", `Blocked (${status}). Vercel Deployment Protection or Vercel Authentication is probably on. Turn it off for Production in Vercel > Settings > Deployment Protection.`);
    else if (status === 404) add("PayFast notification address", "fail", "Not found (404). The file api/payfast/itn.js is missing from the deployment.");
    else if (status >= 300 && status < 400) add("PayFast notification address", "warn", `${here} redirects (${status}). Open the admin page on the final address your customers use.`);
    else add("PayFast notification address", "warn", `Answered with status ${status}.`);
  } catch (error) {
    add("PayFast notification address", "warn", `Could not be reached from the server: ${error.message}`);
  }

  // 2. SITE_URL is no longer used for payments. It is only reported here for information.
  const siteUrl = (process.env.SITE_URL || "").trim().replace(/\/+$/, "");
  if (!siteUrl) {
    add("SITE_URL (not used for payments)", "ok", "Not set. Payments use the address the customer is on.");
  } else if (!/^https:\/\/[^\s/]+/i.test(siteUrl)) {
    add("SITE_URL (not used for payments)", "warn", `"${siteUrl}" is not a valid address, but payments no longer depend on it.`);
  } else if (siteUrl === here) {
    add("SITE_URL (not used for payments)", "ok", `Matches ${here}.`);
  } else {
    let note = "";
    try {
      const status = await probe(siteUrl);
      if (status >= 300 && status < 400) note = ` It redirects (${status}), which is why the old check warned.`;
    } catch (error) { /* ignore */ }
    add("SITE_URL (not used for payments)", "ok", `Set to ${siteUrl}, which is different from ${here}. Payments now send PayFast notifications to ${here}, so you can leave this variable as it is.${note}`);
  }

  return res.status(200).json({ checks });
};
