# Everything Clean in Texas

The website, booking form, lead database and owner dashboard for ecleanintx.com.

- **Website:** plain HTML built by `scripts/build.mjs`. No framework.
- **Server:** one Cloudflare Worker (`worker/`), which handles bookings, leads and the dashboard.
- **Database:** Cloudflare D1, named `ecleanintx-leads`. It already exists and has its tables.
- **Calendar and email alerts:** Google Calendar and Cloudflare Email Sending. Both stay off until their secrets are set.

## Change something

| To change | Edit |
|---|---|
| Phone, hours, location, social links, reviews, "insured" line | `data/business.mjs` |
| Prices, add-ons, discounts, arrival times, crews, closed days | `src/pricing.mjs` |
| Services, questions, the checklist | `data/content.mjs` |
| City pages. Write something true and specific for each one | `data/cities.mjs` |
| Blog posts | `data/posts.mjs` |
| Page layout and wording | `scripts/build.mjs` |
| Look | `src/site.css` |
| Logo | `scripts/make-logo.py`, files in `brand/logo/` |

Push to `main` and Cloudflare rebuilds and deploys the site. A blog post appears on the first build on or after its date. With `DEPLOY_HOOK` set, that happens by itself at about 7 AM.

## First setup

1. In Cloudflare, open **Workers & Pages**, choose **Create application**, then **GitHub**, and pick this repository. Keep the project name `ecleanintx` and the deploy command `npx wrangler deploy`. Leave the build command empty, because the deploy builds the site.
2. Open the Worker, then **Settings**, then **Variables and Secrets**. Add the secrets below. Never put them in this repository.
3. Check the `workers.dev` address. Search engines are told to ignore it.
4. The live address is set by `routes` in `wrangler.jsonc`. A redirect rule in Cloudflare sends `www` to it.

| Secret | Needed for | Notes |
|---|---|---|
| `ADMIN_PASSWORD` | The dashboard at `/admin/` | 12 characters or more. The dashboard stays locked without it. |
| `ALERT_EMAIL` | An email with the full details of every new lead | One address, or several with commas. Each one must first be added and verified in Cloudflare under Email Service, Destination addresses. |
| `GOOGLE_CALENDAR_ID`, `GOOGLE_SA_EMAIL`, `GOOGLE_SA_KEY` | Two-way Google Calendar | See below. |
| `DEPLOY_HOOK` | Blog posts publishing themselves | In the Worker: Settings, Builds, Deploy Hooks. Create one for `main` and paste its address. |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET` | Spam check on the form | Optional. A hidden field and a rate limit already run. Set both or neither. |

### Google Calendar

1. In Google Cloud, create a project and turn on the Google Calendar API.
2. Create a service account and a JSON key. `client_email` is `GOOGLE_SA_EMAIL` and `private_key` is `GOOGLE_SA_KEY`.
3. In Google Calendar, share the calendar with that email and allow it to **make changes to events**.
4. Copy the calendar's ID from its settings into `GOOGLE_CALENDAR_ID`.

Any event marked "busy" blocks that time on the website. All-day events start out as "free" in Google, so switch them to "busy" to block a day.

## How booking works

- The server works out the price. A price sent by the browser is ignored.
- A held time cannot be booked twice. If two people send the same time, the second lead is saved and flagged so nobody is lost.
- Jobs over four on-site hours take the whole day and start in the morning.
- Marking a lead **Lost** frees its time and removes the calendar event.
- If Google or email is down, the lead is still saved, and the dashboard shows the problem.

## Run it on a computer

```
npm install
echo 'ADMIN_PASSWORD="pick-something-long"' > .dev.vars
npm run dev
npm test
```
