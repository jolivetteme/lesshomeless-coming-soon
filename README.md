# LessHomeless — Coming Soon

A standalone HTML, CSS, and JavaScript Coming Soon website. This is the marketing page only; it is not the LessHomeless application.

## Included
- LessHomeless purple-and-teal visual identity
- Responsive desktop and mobile layout with the app concept preview
- Light/dark theme toggle, with the preview using the opposite theme
- Email signup form with browser and server validation, clear status messages, and a hidden spam honeypot
- Cloudflare Pages Function at `/api/signup` that stores normalized, unique addresses in Cloudflare D1

## Signup data and privacy
The form submits only to this site's `/api/signup` endpoint. Email addresses are normalized to lowercase and stored in a D1 table with a signup timestamp. Duplicate addresses are safely treated as already signed up. No email is sent by this feature; it records interest for a later launch update. Do not promise an email update until a mail delivery provider is connected.

The Function rejects cross-origin browser submissions, malformed or oversized payloads, invalid addresses, and filled honeypots. These are lightweight anti-abuse measures, not a substitute for edge rate limiting if abuse becomes significant. Do not expose database credentials or bind secrets in browser code.

## Cloudflare Pages setup

1. In Cloudflare, open **Workers & Pages** and select the existing Pages project connected to this repository. Confirm the project deploys this repository's root as a plain static site (no framework preset or build command; the project root is the build output directory).
2. Create two D1 databases in the same Cloudflare account: `lesshomeless-signups` for production and `lesshomeless-signups-preview` for preview deployments. Keeping the preview database separate prevents test submissions from entering the production list.
3. Apply the schema to both databases from this repository root:
   ```sh
   npx wrangler d1 execute lesshomeless-signups --remote --file=./migrations/0001_create_signups.sql
   npx wrangler d1 execute lesshomeless-signups-preview --remote --file=./migrations/0001_create_signups.sql
   ```
4. In the Pages project, open **Settings → Bindings → Add → D1 database**. For the **Production** environment, bind the variable name `SIGNUPS` to `lesshomeless-signups`. Select the **Preview** environment and bind the same variable name `SIGNUPS` to `lesshomeless-signups-preview`. Save and redeploy after adding or changing either binding.
5. Push/merge the code to the production branch and wait for the Pages deployment to complete. Do not announce that production signups are being saved until the production check below succeeds.

No D1 database IDs or credentials are committed here. The bindings are selected in the Cloudflare dashboard, and the migration contains only the table schema. The current signup feature does not require email-provider credentials.

## Local development and testing

To test the page and Function with a local D1 database, create a D1 database in Cloudflare first, then run:

```sh
npx wrangler pages dev . --d1 SIGNUPS=<D1_DATABASE_ID>
```

Wrangler uses local persisted D1 data by default. Apply the schema to its local database before submitting a signup:

```sh
npx wrangler d1 execute lesshomeless-signups --local --file=./migrations/0001_create_signups.sql
```

Then open the local URL Wrangler prints and check:
- A valid address shows the success message; check the local `signups` table to confirm one stored row.
- Submitting the same address with different capitalization does not create another row.
- An invalid address is rejected; the page shows a helpful message.
- An unavailable Function or database shows an error and does not claim success.
- The visual design and theme toggle remain unchanged.

For the production end-to-end check, submit a test address you control on the deployed page, then inspect the D1 `signups` table in Cloudflare and confirm the normalized address and timestamp. Delete the test row afterward if desired. Confirm an invalid address is rejected too. The page should only be described as storing signups after this check passes.

## Static preview

Opening `index.html` directly or using a static-only server does not run the Pages Function, so signup will show an unavailable-service error. To test signup use Wrangler Pages dev or a deployed Pages preview with the D1 binding configured.
