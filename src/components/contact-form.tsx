"use client";

import { type FormEvent, useState } from "react";

type Status = { success: string } | { error: string };

export default function ContactForm() {
  const [status, setStatus] = useState<Status | null>(null);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    setStatus(null);
    setSending(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const result: Status = await response.json();
      if ("error" in result) {
        setStatus(result);
      } else if (response.ok && result.success) {
        form.reset();
        setStatus(result);
      } else {
        throw new Error();
      }
    } catch {
      setStatus({
        error:
          "could not send your message. please try again or email team@gtfol.dev.",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <form
      method="post"
      action="/api/contact"
      onSubmit={handleSubmit}
      className="mb-8 space-y-4"
    >
      <label hidden>
        leave this field empty
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <div>
        <label htmlFor="name" className="block mb-2">
          name
        </label>
        <input
          type="text"
          id="name"
          name="name"
          maxLength={100}
          required
          className="w-full p-2 bg-void-purple focus:bg-void-purple-hover text-white rounded focus:outline-none"
        />
      </div>
      <div>
        <label htmlFor="email" className="block mb-2">
          email
        </label>
        <input
          type="email"
          id="email"
          name="email"
          maxLength={254}
          required
          className="w-full p-2 bg-void-purple focus:bg-void-purple-hover text-white rounded focus:outline-none"
        />
      </div>
      <div>
        <label htmlFor="subject" className="block mb-2">
          subject
        </label>
        <input
          type="text"
          id="subject"
          name="subject"
          maxLength={150}
          required
          className="w-full p-2 bg-void-purple focus:bg-void-purple-hover text-white rounded focus:outline-none"
        />
      </div>
      <div>
        <label htmlFor="message" className="block mb-2">
          message
        </label>
        <textarea
          id="message"
          name="message"
          maxLength={5000}
          rows={4}
          required
          className="w-full p-2 bg-void-purple focus:bg-void-purple-hover text-white rounded focus:outline-none"
        />
      </div>
      <button
        type="submit"
        disabled={sending}
        className="bg-hype-purple hover:bg-hype-purple-hover text-white font-bold py-2 px-4 rounded focus:outline-none focus:ring-2 focus:ring-hype-purple"
      >
        {sending ? "sending…" : "send message"}
      </button>
      {status && (
        <div
          role="status"
          className={"success" in status ? "text-green-500" : "text-red-500"}
        >
          {"success" in status ? status.success : status.error}
        </div>
      )}
    </form>
  );
}
