const MAX_BODY_BYTES = 2048;
const MIN_SUBMIT_AGE_MS = 1500;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

export async function onRequestPost({ request, env }) {
  // Reject cross-site browser submissions. Requests without Origin can still come
  // from privacy tools and non-browser clients, so validation and the honeypot
  // remain the primary controls.
  const origin = request.headers.get("Origin");
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(request.url).host) {
        return json({ error: "Please submit the form from the LessHomeless website." }, 403);
      }
    } catch {
      return json({ error: "Invalid request." }, 400);
    }
  }

  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return json({ error: "Invalid request format." }, 415);
  }

  const length = Number(request.headers.get("content-length") || 0);
  if (length > MAX_BODY_BYTES) return json({ error: "Request is too large." }, 413);

  let payload;
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
      return json({ error: "Request is too large." }, 413);
    }
    payload = JSON.parse(rawBody);
  } catch {
    return json({ error: "Please enter a valid email address." }, 400);
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return json({ error: "Please enter a valid email address." }, 400);
  }

  // Quietly discard likely bots without revealing the honeypot to them.
  if (typeof payload.website === "string" && payload.website.trim()) {
    return json({ ok: true });
  }

  const submittedAt = Number(payload.submittedAt);
  if (!Number.isFinite(submittedAt) || Date.now() - submittedAt < MIN_SUBMIT_AGE_MS) {
    return json({ error: "Please wait a moment and try again." }, 400);
  }

  if (typeof payload.email !== "string") {
    return json({ error: "Please enter a valid email address." }, 400);
  }

  const email = payload.email.trim().toLowerCase();
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ||
    /[\r\n]/.test(email)
  ) {
    return json({ error: "Please enter a valid email address." }, 400);
  }

  if (!env.SIGNUPS) {
    return json({ error: "Signups are temporarily unavailable. Please try again later." }, 503);
  }

  try {
    await env.SIGNUPS.prepare(
      "INSERT INTO signups (email, created_at) VALUES (?, datetime('now')) ON CONFLICT(email) DO NOTHING",
    ).bind(email).run();
    return json({ ok: true });
  } catch {
    return json({ error: "We couldn't save your signup. Please try again in a moment." }, 503);
  }
}

export async function onRequestGet() {
  return new Response(null, {
    status: 405,
    headers: { allow: "POST", "cache-control": "no-store" },
  });
}
