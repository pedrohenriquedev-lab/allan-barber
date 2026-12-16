const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const SESSION_KEY = "allan-barber-auth-session";

export const isSupabaseConfigured = Boolean(supabaseUrl && publishableKey);

function readSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); }
  catch { return null; }
}

function saveSession(session) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}

async function getAccessToken() {
  const session = readSession();
  if (!session?.access_token) return null;
  if (session.expires_at && session.expires_at > Math.floor(Date.now() / 1000) + 30) return session.access_token;
  if (!session.refresh_token) { saveSession(null); return null; }

  const response = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: publishableKey },
    body: JSON.stringify({ refresh_token: session.refresh_token }),
  });
  if (!response.ok) { saveSession(null); return null; }
  const refreshed = await response.json();
  saveSession({ ...refreshed, expires_at: Math.floor(Date.now() / 1000) + (refreshed.expires_in || 3600) });
  return refreshed.access_token;
}

async function request(path, options = {}, authenticated = false) {
  if (!isSupabaseConfigured) throw new Error("Supabase não configurado.");
  const token = authenticated ? await getAccessToken() : null;
  const response = await fetch(`${supabaseUrl}${path}`, {
    ...options,
    headers: {
      apikey: publishableKey,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.message || body?.msg || "Falha ao comunicar com o Supabase.");
  return body;
}

export const supabase = isSupabaseConfigured ? {
  auth: {
    async signInWithPassword({ email, password }) {
      try {
        const data = await request("/auth/v1/token?grant_type=password", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        saveSession({ ...data, expires_at: Math.floor(Date.now() / 1000) + (data.expires_in || 3600) });
        return { data: { user: data.user }, error: null };
      } catch (error) { return { data: { user: null }, error }; }
    },
    async signOut() {
      try { await request("/auth/v1/logout", { method: "POST" }, true); }
      finally { saveSession(null); }
    },
  },
  from(table) {
    let selected = "*";
    let filters = [];
    return {
      select(columns) { selected = columns || "*"; return this; },
      eq(column, value) { filters.push(`${encodeURIComponent(column)}=eq.${encodeURIComponent(value)}`); return this; },
      async maybeSingle() {
        try {
          const query = [`select=${encodeURIComponent(selected)}`, ...filters, "limit=1"].join("&");
          const rows = await request(`/rest/v1/${encodeURIComponent(table)}?${query}`, {}, true);
          return { data: rows?.[0] || null, error: null };
        } catch (error) { return { data: null, error }; }
      },
    };
  },
} : null;
