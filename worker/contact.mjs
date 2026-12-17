const failed = (error, status) => Response.json({ error }, { status });
const delivered = () => Response.json({ success: "message sent successfully" });
const unavailable = () =>
  failed("message could not be sent. try again or email team@gtfol.dev.", 503);

async function readForm(request) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request.body) {
    bytes += chunk.byteLength;
    if (bytes > 32768) return null;
    chunks.push(chunk);
  }
  return JSON.parse(await new Blob(chunks).text());
}

export default {
  async fetch(request, env) {
    if (request.method !== "POST") return failed("method not allowed", 405);
    if (request.headers.get("Origin") !== new URL(request.url).origin)
      return failed("invalid origin", 403);
    if (
      request.headers.get("Content-Type")?.split(";")[0].trim() !==
      "application/json"
    )
      return failed("expected JSON", 415);

    const key = request.headers.get("CF-Connecting-IP") || "unknown";
    if (!(await env.SUBMISSIONS.limit({ key })).success)
      return failed("too many requests. try again in a minute.", 429);

    const form = await readForm(request).catch(() => null);
    if (!form || typeof form !== "object")
      return failed("invalid request", 400);
    if (form.website) return delivered();
    const limits = { name: 100, email: 254, subject: 150, message: 5000 };
    for (const [field, max] of Object.entries(limits)) {
      const value = form[field];
      if (
        typeof value !== "string" ||
        !value.trim() ||
        value.length > max ||
        (field !== "message" && /[\x00-\x1f\x7f]/.test(value))
      )
        return failed("invalid " + field, 400);
    }
    const email = form.email.trim();
    if (
      !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(
        email,
      )
    )
      return failed("invalid email", 400);
    if (!env.CONTACT_TO) return unavailable();
    try {
      await env.EMAIL.send({
        from: "team@gtfol.dev",
        to: env.CONTACT_TO,
        replyTo: email,
        subject: "[gtfol] " + form.subject.trim(),
        text: form.name.trim() + " <" + email + ">\n\n" + form.message.trim(),
      });
      return delivered();
    } catch {
      return unavailable();
    }
  },
};
