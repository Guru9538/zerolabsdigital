export async function onRequestGet(context) {
  const { env } = context;
  const headers = { "Content-Type": "application/json" };
  const defaultStun = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" }
  ];

  // Option A: Metered.ca TURN API (server-side secret key)
  if (env.METERED_TURN_DOMAIN && env.METERED_TURN_API_KEY) {
    try {
      const r = await fetch(`https://${env.METERED_TURN_DOMAIN}/api/v1/turn/credentials?apiKey=${env.METERED_TURN_API_KEY}`);
      if (r.ok) {
        const iceServers = await r.json();
        return new Response(JSON.stringify({ ok: true, provider: "metered", iceServers }), { status: 200, headers });
      }
    } catch (e) {}
  }

  // Option B: Static TURN server configured in Cloudflare Env Vars (never exposed in frontend source)
  if (env.TURN_URL && env.TURN_USERNAME && env.TURN_CREDENTIAL) {
    return new Response(JSON.stringify({
      ok: true,
      provider: "env-turn",
      iceServers: [
        ...defaultStun,
        { urls: env.TURN_URL, username: env.TURN_USERNAME, credential: env.TURN_CREDENTIAL }
      ]
    }), { status: 200, headers });
  }

  return new Response(JSON.stringify({ ok: true, provider: "stun-only", iceServers: defaultStun }), { status: 200, headers });
}
