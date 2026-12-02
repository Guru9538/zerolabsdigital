export async function onRequestGet(context) {
  const { env } = context;
  const headers = { "Content-Type": "application/json" };
  const defaultStun = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" }
  ];

  const domain = (env.METERED_TURN_DOMAIN || "").trim();
  const apiKey = (env.METERED_TURN_API_KEY || "").trim();
  let debugError = null;

  if (domain && apiKey) {
    try {
      const r = await fetch(`https://${domain}/api/v1/turn/credentials?apiKey=${encodeURIComponent(apiKey)}`);
      if (r.ok) {
        const iceServers = await r.json();
        return new Response(JSON.stringify({ ok: true, provider: "metered", iceServers }), { status: 200, headers });
      }
      debugError = `HTTP ${r.status}`;
    } catch (e) {
      debugError = e.message || "fetch-error";
    }
  }

  return new Response(JSON.stringify({
    ok: true,
    provider: "stun-only",
    hasDomain: !!domain,
    hasKey: !!apiKey,
    debugError,
    iceServers: defaultStun
  }), { status: 200, headers });
}
