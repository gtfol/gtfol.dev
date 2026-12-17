export function onRequest({ request, env }) {
  return env.CONTACT.fetch(request);
}
