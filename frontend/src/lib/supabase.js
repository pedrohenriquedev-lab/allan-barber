const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://oxlbejbnocbvzusycdvy.supabase.co";
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_4mit-owS0KhvSDs38MQzvw_vbjIsK_8";
const SESSION_KEY = "allan-barber-auth-session";

export const isSupabaseConfigured = Boolean(supabaseUrl && publishableKey);

function readSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); }
  catch { return null; }
}
function saveSession(session) {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  } catch { /* storage unavailable */ }
}
async function accessToken() {
  const session = readSession();
  if (!session?.access_token) return null;
  if (session.expires_at > Math.floor(Date.now() / 1000) + 45) return session.access_token;
  if (!session.refresh_token) { saveSession(null); return null; }
  const response = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: publishableKey },
    body: JSON.stringify({ refresh_token: session.refresh_token }),
  });
  if (!response.ok) { saveSession(null); return null; }
  const next = await response.json();
  saveSession({ ...next, expires_at: Math.floor(Date.now() / 1000) + (next.expires_in || 3600) });
  return next.access_token;
}
async function request(path, { method = "GET", body, headers = {}, authenticated = false, prefer } = {}) {
  if (!isSupabaseConfigured) throw new Error("Supabase não configurado na hospedagem.");
  const token = authenticated ? await accessToken() : null;
  const response = await fetch(`${supabaseUrl}${path}`, {
    method,
    headers: {
      apikey: publishableKey,
      Authorization: `Bearer ${token || publishableKey}`,
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(prefer ? { Prefer: prefer } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const raw = await response.text();
  let data = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  if (!response.ok) {
    const message = data?.message || data?.msg || data?.hint || data?.error_description || "Falha ao comunicar com o Supabase.";
    const error = new Error(message);
    error.status = response.status;
    error.code = data?.code;
    throw error;
  }
  return data;
}
function queryBuilder(table) {
  let columns = "*";
  let filters = [];
  let ordering = "";
  let operation = "select";
  let payload = null;
  let returning = false;
  const builder = {
    select(value = "*") { columns = value; if (operation !== "select") returning = true; return builder; },
    eq(column, value) { filters.push(`${encodeURIComponent(column)}=eq.${encodeURIComponent(value)}`); return builder; },
    order(column, { ascending = true } = {}) { ordering = `&order=${encodeURIComponent(column)}.${ascending ? "asc" : "desc"}`; return builder; },
    insert(values) { operation = "insert"; payload = values; return builder; },
    update(values) { operation = "update"; payload = values; return builder; },
    delete() { operation = "delete"; return builder; },
    async maybeSingle() {
      try {
        const rows = await run();
        return { data: Array.isArray(rows) ? (rows[0] || null) : rows, error: null };
      } catch (error) { return { data: null, error }; }
    },
    async single() {
      const result = await builder.maybeSingle();
      if (!result.error && !result.data) return { data: null, error: new Error("Registro não encontrado.") };
      return result;
    },
    then(resolve, reject) { return run().then(resolve, reject); },
  };
  async function run() {
    const query = filters.length ? `?${filters.join("&")}` : "?";
    const suffix = operation === "select" ? `select=${encodeURIComponent(columns)}${ordering}` :
      returning ? `select=${encodeURIComponent(columns)}` : "";
    const path = `/rest/v1/${encodeURIComponent(table)}${query}${suffix ? (query.endsWith("?") ? "" : "&") + suffix : ""}`;
    const method = operation === "select" ? "GET" : operation === "insert" ? "POST" : operation === "update" ? "PATCH" : "DELETE";
    const prefer = operation === "insert" || operation === "update" || operation === "delete"
      ? (returning ? "return=representation" : "return=minimal") : undefined;
    return request(path, { method, body: payload, authenticated: true, prefer });
  }
  return builder;
}
export const supabase = isSupabaseConfigured ? {
  auth: {
    async signInWithPassword({ email, password }) {
      try {
        const data = await request("/auth/v1/token?grant_type=password", {
          method: "POST", body: { email, password },
        });
        saveSession({ ...data, expires_at: Math.floor(Date.now() / 1000) + (data.expires_in || 3600) });
        return { data: { user: data.user, session: data }, error: null };
      } catch (error) { return { data: { user: null, session: null }, error }; }
    },
    async signOut() {
      try { await request("/auth/v1/logout", { method: "POST", authenticated: true }); }
      finally { saveSession(null); }
    },
    async getSession() { return { data: { session: readSession() }, error: null }; },
  },
  from: queryBuilder,
  async rpc(name, args = {}) {
    return request(`/rest/v1/rpc/${encodeURIComponent(name)}`, {
      method: "POST", body: args, authenticated: false,
    });
  },
} : null;
