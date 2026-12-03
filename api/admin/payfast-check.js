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

  const siteUrl = (process.env.SITE_URL || "").trim();
  let base = `https://${req.headers.host}`;
  if (!siteUrl) {
    add("SITE_URL", "warn", `Not set, so PayFast notifications go to ${base}.`);
  } else if (!/^https:\/\/[^\s/]+/i.test(siteUrl)) {
    add("SITE_URL", "fail", `"${siteUrl}" is not a valid address. It must start with https:// (for example https://blessing-dev-solutions-sxcb.vercel.app).`);
  } else {
    base = siteUrl.replace(/\/+$/, "");
    add("SITE_URL", "ok", `PayFast notifications go to ${base}/api/payfast/itn`);
  }

  for (const id of Object.keys(DEFAULT_PLANS)) {
    try {
      const plan = await getPlan(id, { publishedOnly: true });
      add(`Plan "${id}"`, plan ? "ok" : "fail", plan ? `${plan.name}: R${plan.amount} per month (${USE_DATABASE ? "from the database" : "from api/_lib/plans.js"})` : "Not found or hidden.");
    } catch (error) {
      add(`Plan "${id}"`, "fail", `Could not be loaded: ${error.message}`);
    }
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const response = await fetch(`${base}/api/payfast/itn`, { method: "GET", redirect: "manual", signal: controller.signal });
    clearTimeout(timer);
    if (response.status === 405) add("PayFast notification address", "ok", "Reachable from the internet.");
    else if (response.status === 401 || response.status === 403) add("PayFast notification address", "fail", `Blocked (${response.status}). Vercel Deployment Protection or Vercel Authentication is probably on. Turn it off for Production in Vercel > Settings > Deployment Protection.`);
    else if (response.status === 404) add("PayFast notification address", "fail", "Not found (404). The file api/payfast/itn.js is missing from the deployment.");
    else if (response.status >= 300 && response.status < 400) add("PayFast notification address", "warn", `Redirects (${response.status}). PayFast may not follow redirects. Point SITE_URL at the final address.`);
    else add("PayFast notification address", "warn", `Answered with status ${response.status}.`);
  } catch (error) {
    add("PayFast notification address", "warn", `Could not be reached from the server: ${error.message}`);
  }

  return res.status(200).json({ checks });
};
