import { db } from "./db.js";
import { decrypt } from "./crypto.js";

const TEMP_NUMB_BASE = "https://temp-numb.vercel.app/api/v1";

// In-memory cache for catalog-style GETs, so we don't hammer the
// 60 req/min per-key rate limit on every customer page load.
const catalogCache = new Map();
const CATALOG_TTL_MS = 5 * 60 * 1000;

async function getResellerApiKey() {
  const { data, error } = await db
    .from("reseller_settings")
    .select("api_key_encrypted")
    .single();
  if (error || !data || !data.api_key_encrypted) {
    throw new Error("Reseller API key is not configured yet. Go to Admin -> Settings.");
  }
  return decrypt(data.api_key_encrypted);
}

async function callTempNumb(path, { method = "GET", body, customerId, relatedOrderId, cacheable } = {}) {
  if (cacheable && method === "GET") {
    const cached = catalogCache.get(path);
    if (cached && Date.now() - cached.at < CATALOG_TTL_MS) return cached.body;
  }

  const apiKey = await getResellerApiKey();

  const res = await fetch(`${TEMP_NUMB_BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  let responseBody = null;
  try {
    responseBody = await res.json();
  } catch {
    // non-JSON response
  }

  // Audit log every call, per the security requirement.
  await db.from("provider_api_log").insert({
    endpoint: path,
    method,
    request_body: body ?? null,
    response_status: res.status,
    response_body: responseBody,
    related_customer_id: customerId ?? null,
    related_order_id: relatedOrderId ?? null,
  });

  // Temp-Numb's own error shape is { message: "..." } (see api/_lib/shared.js
  // -> error() on the mother site), not { error: "..." }. We check both so
  // this keeps working even if that ever changes.
  if (!res.ok || responseBody?.success === false) {
    const message = responseBody?.message || responseBody?.error || `Temp-Numb API error ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    err.body = responseBody;

    // Temp-Numb returns HTTP 402 with a message containing "Insufficient
    // balance" whenever the RESELLER's own wallet can't cover an order
    // (see v1RequestNumber / requestServer3Numbers / requestServer4Numbers
    // in the mother site's api/v1/[...slug].js). This is the exact signal
    // the child site uses to trigger "under maintenance" mode for
    // customers instead of exposing the real reason.
    const looksLikeInsufficientBalance = res.status === 402 || /insufficient/i.test(message);

    if (looksLikeInsufficientBalance) {
      err.insufficientBalance = true;
      const { data: settingsRow } = await db.from("reseller_settings").select("id").maybeSingle();
      if (settingsRow) {
        await db
          .from("reseller_settings")
          .update({ low_balance_alert: true, low_balance_at: new Date().toISOString() })
          .eq("id", settingsRow.id);
      }
    }

    throw err;
  }

  if (cacheable && method === "GET") catalogCache.set(path, { at: Date.now(), body: responseBody });
  return responseBody;
}

// server: "1" | "2" | "3" | "4" — which mother-site provider pool to use.
// Defaults to "1" (numberpanel.tech) to match the mother site's own default.
export const tempNumb = {
  listServices: (server = "1") =>
    callTempNumb(`/services?server=${encodeURIComponent(server)}`, { cacheable: true }),

  // For server 4, each returned country includes a `countryId` — that's
  // what must be passed back to requestNumber(), NOT the country code.
  listCountries: (service, server = "1") =>
    callTempNumb(`/countries?service=${encodeURIComponent(service)}&server=${encodeURIComponent(server)}`, { cacheable: true }),

  // country: required for servers 1/2/3. countryId: required for server 4
  // (pass null/omit for other servers). quantity: 1-5, only honored by
  // servers 3 and 4 (server 1/2 always return exactly one number).
  requestNumber: (service, { server = "1", country, countryId, quantity } = {}, customerId, relatedOrderId) =>
    callTempNumb("/request_number", {
      method: "POST",
      body: {
        service,
        server,
        ...(country ? { country } : {}),
        ...(countryId != null ? { countryId } : {}),
        ...(quantity ? { quantity } : {}),
      },
      customerId,
      relatedOrderId,
    }),

  checkOtp: (providerRequestId, customerId, relatedOrderId) =>
    callTempNumb(`/check_otp?id=${encodeURIComponent(providerRequestId)}`, { customerId, relatedOrderId }),

  releaseNumber: (providerRequestId, customerId, relatedOrderId) =>
    callTempNumb("/release_number", { method: "POST", body: { id: providerRequestId }, customerId, relatedOrderId }),

  myNumbers: (customerId) => callTempNumb("/my_numbers", { customerId }),

  listSmmServices: () => callTempNumb("/smm/services", { cacheable: true }),

  placeSmmOrder: (serviceId, quantity, link, customerId, relatedOrderId) =>
    callTempNumb("/smm/order", { method: "POST", body: { serviceId, quantity, link }, customerId, relatedOrderId }),

  listSmmOrders: () => callTempNumb("/smm/orders", { cacheable: true }),
};
