export async function onRequestPost(context) {
  const { request, env } = context;
  const corsHeaders = {
    "Access-Control-Allow-Origin": new URL(request.url).origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Content-Type": "application/json"
  };

  try {
    const body = await request.json();
    const { to, cc, bcc, subject, text, html, replyTo, attachments } = body || {};

    if (!to || !subject || (!text && !html)) {
      return new Response(JSON.stringify({ ok: false, error: "Missing required fields: to, subject, body." }), { status: 400, headers: corsHeaders });
    }

    const resendKey = (env.RESEND_API_KEY || "").trim();
    if (!resendKey) {
      return new Response(JSON.stringify({
        ok: false,
        error: "External email service is not configured. Set RESEND_API_KEY and EMAIL_FROM in Cloudflare Pages Environment Variables."
      }), { status: 503, headers: corsHeaders });
    }

    const fromAddress = (env.EMAIL_FROM || "ZERO Labs DIGITALS <onboarding@resend.dev>").trim();
    const payload = {
      from: fromAddress,
      to: Array.isArray(to) ? to : [to],
      subject,
      text: text || "",
      html: html || `<p>${String(text || "").replace(/\n/g, "<br/>")}</p>`
    };
    if (cc && cc.length) payload.cc = Array.isArray(cc) ? cc : [cc];
    if (bcc && bcc.length) payload.bcc = Array.isArray(bcc) ? bcc : [bcc];
    if (replyTo) payload.reply_to = replyTo;
    if (Array.isArray(attachments) && attachments.length) {
      payload.attachments = attachments.map(a => ({
        filename: a.name,
        content: String(a.dataUrl || "").split(",")[1] || ""
      }));
    }

    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      return new Response(JSON.stringify({ ok: false, error: data.message || `Email provider rejected request (HTTP ${resp.status}).` }), { status: resp.status, headers: corsHeaders });
    }
    return new Response(JSON.stringify({ ok: true, id: data.id }), { status: 200, headers: corsHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: err.message || "Internal server error" }), { status: 500, headers: corsHeaders });
  }
}
