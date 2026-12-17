import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker/contact.mjs";

const origin = "https://www.gtfol.dev";
const form = {
  name: "A Reader",
  email: "test+mail@example.org",
  subject: "Hello",
  message: "Line one\nLine two",
};
const inbox = "inbox@example.org";

async function submit(data, options = {}) {
  const messages = [];
  const response = await worker.fetch(
    new Request(origin + "/api/contact", {
      method: "POST",
      headers: {
        origin,
        "content-type": "application/json",
        ...options.headers,
      },
      body: typeof data === "string" ? data : JSON.stringify(data),
    }),
    {
      EMAIL: { send: async (message) => messages.push(message) },
      CONTACT_TO: inbox,
      SUBMISSIONS: { limit: async () => ({ success: true }) },
      ...options.env,
    },
  );
  return { messages, status: response.status, result: await response.json() };
}

test("the server controls delivery and replies go to the visitor", async () => {
  const { messages, status, result } = await submit({
    ...form,
    to: form.email,
    from: form.email,
  });
  assert.equal(status, 200);
  assert.ok(result.success);
  assert.deepEqual(messages, [
    {
      from: "team@gtfol.dev",
      to: inbox,
      replyTo: form.email,
      subject: "[gtfol] Hello",
      text: "A Reader <test+mail@example.org>\n\nLine one\nLine two",
    },
  ]);
});

test("rejects malformed, oversized, and unsafe fields before sending", async () => {
  for (const value of [
    "{",
    " ".repeat(32769),
    {},
    { ...form, email: "bad" },
    { ...form, message: " " },
    { ...form, name: "a".repeat(101) },
    { ...form, subject: "hi\r\nBcc: test@example.org" },
    { ...form, email: "a@a.com,b@b.com" },
    { ...form, message: "a".repeat(5001) },
  ]) {
    const { status, messages } = await submit(value);
    assert.equal(status, 400);
    assert.equal(messages.length, 0);
  }
});

test("blocks cross-origin posts, non-JSON and excessive requests", async () => {
  assert.equal(
    (await submit(form, { headers: { origin: "https://example.org" } })).status,
    403,
  );
  assert.equal(
    (await submit(form, { headers: { "content-type": "text/plain" } })).status,
    415,
  );
  const limited = await submit(form, {
    env: { SUBMISSIONS: { limit: async () => ({ success: false }) } },
  });
  assert.equal(limited.status, 429);
  assert.equal(limited.messages.length, 0);
});

test("drops honeypot submissions without emailing", async () => {
  const { status, messages } = await submit({ ...form, website: "spam" });
  assert.equal(status, 200);
  assert.equal(messages.length, 0);
});

test("mail failures are retryable and private", async () => {
  const { status, result } = await submit(form, {
    env: {
      EMAIL: {
        send: async () => {
          throw Error(inbox);
        },
      },
    },
  });
  assert.equal(status, 503);
  assert.ok(result.error);
  assert.equal(result.error.includes(inbox), false);
  assert.equal((await submit(form, { env: { CONTACT_TO: "" } })).status, 503);
});
