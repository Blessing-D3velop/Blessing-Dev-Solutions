// Plan names and monthly prices (in rand) that PayFast charges.
const { db } = require("./supabase");

// false = use the list below. It must match PLANS in script.js (same ids, names and prices).
// true  = read the plans from the database instead (what you edit in admin.html > Monthly plans).
// Keep this the same as FROM_DATABASE.plans in content.js.
const USE_DATABASE = false;

const DEFAULT_PLANS = {
  basic: { name: "Basic", amount: 199 },
  growth: { name: "Growth", amount: 299 },
  premium: { name: "Premium", amount: 399 }
};

async function getPlan(id, { publishedOnly = false } = {}) {
  id = String(id || "");
  if (!/^[a-z0-9_]{2,30}$/.test(id)) return null;

  if (!USE_DATABASE || !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
    return DEFAULT_PLANS[id] || null;
  }

  try {
    const rows = await db(`plans?id=eq.${id}${publishedOnly ? "&published=eq.true" : ""}&select=id,name,amount&limit=1`);
    const row = rows && rows[0];
    return row ? { name: row.name, amount: Number(row.amount) } : null;
  } catch (error) {
    const code = error.detail && error.detail.code;
    if (code === "PGRST205" || code === "42P01") return DEFAULT_PLANS[id] || null; // table not created yet
    throw error;
  }
}

module.exports = { getPlan, DEFAULT_PLANS, USE_DATABASE };
