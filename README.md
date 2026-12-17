# gtfol.dev

Cloudflare Pages serves the Next.js export. The contact form posts to `/api/contact`, which sends plain text through the private `gtfol-contact` Worker.

## Development

Use Node 24. Run `npm ci`, then `npm run dev` for the site. To test the form locally, build with `npm run build` and run these in separate terminals.

```sh
npx wrangler dev --config worker/wrangler.jsonc --local --var CONTACT_TO:inbox@example.org
npm run preview
```

Submit the form at the Pages URL. Wrangler captures mail locally.

## Deployment

Sign in with Wrangler. Set `NEXT_PUBLIC_POSTHOG_KEY` and `NEXT_PUBLIC_POSTHOG_HOST` before building with analytics.

```sh
npm ci
npm run typecheck
node --test tests/*.test.mjs
npm run build
npx wrangler deploy --config worker/wrangler.jsonc
npm run deploy -- --branch preview
```

For first-time setup, verify the destination in Cloudflare Email Routing and set it with `npx wrangler secret put CONTACT_TO --config worker/wrangler.jsonc`. Create the Pages project with `npx wrangler pages project create gtfol-site --production-branch main` before the first Pages deploy.

Check the preview homepage, contact form, privacy policy, terms and Apple merchant verification file. Publish the same build with `npm run deploy -- --branch main`. Keep both hosts attached to Pages. The Cloudflare rule `Redirect gtfol.dev to www` matches only the root hostname and sends a 308 to `https://www.gtfol.dev` with the original path and query string.
