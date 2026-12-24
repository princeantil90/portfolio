<p align="center">
  <img src="/public/favicon.svg" width="50" alt="Logo" />
</p>
<h1 align="center">Personal portfolio</h1>

[![Site preview](/public/site-preview.png)](https://hamishw.com)

My design portfolio to showcase a few projects. Built with [Remix](https://remix.run/), [Three.js](https://threejs.org/), and [Framer Motion](https://www.framer.com/motion/). View the [live site](https://hamishw.com) or check out a live version of the [components storybook](https://storybook.hamishw.com).

## Install & run

Make sure you have nodejs `19.9.0` or higher and npm `9.6.3` or higher installed. Install dependencies with:

```bash
npm install
```

Once it's done start up a local server with:

```bash
npm run dev
```

To view the components storybook:

```bash
npm run dev:storybook
```

## Deployment

The site runs on Hostinger as a Node.js web app (`server.js`), deployed from GitHub on every push to `master`. Hostinger build settings:

- Application type: Express, entry file `server.js`
- Build command: `npm run build`, Node 22
- Environment variables: the same settings as `.dev.vars.example` (`CMS_URL`, `PA_SHARED_SECRET`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, ...), plus optional `TRUST_PROXY` (proxy hops in front of Node, default `1`) and `KV_FILE` (where the content cache and queued leads are stored, default `~/.pa-portfolio/kv.json`)
- Optional tracking IDs (also editable in WordPress): `GA4_ID`, `GTM_ID`, `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`, `CLARITY_ID`, `LINKEDIN_PARTNER_ID`, `LINKEDIN_CONVERSION_ID`, `META_PIXEL_ID`, `META_DOMAIN_VERIFICATION`
- Lead emails while WordPress is not connected (Node hosting only; any SMTP service): `SMTP_HOST`, `SMTP_PORT` (465 TLS, or 587 STARTTLS), `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` (defaults to `SMTP_USER`), `LEAD_NOTIFY_EMAIL` (defaults to the site's public email) and `LEAD_AUTOREPLY=1` to also send the visitor a confirmation (one per address per day). Once WordPress is connected it sends these emails instead, and skips leads the site already emailed.

Run the production server locally with `npm run preview`. The Cloudflare Pages setup still works: `npm run deploy:cloudflare`.

## Permissions

I'm cool with anyone using the code or parts of the code for their own site, it is open source so people can learn from it and adapt it. However, I would encourage you to modify the theme and components it to make it your own. If you are using the site's design largely unmodified, I'd appreciate being credited as the designer of the website.

I do not give permission to present any of my projects as your own (this is being actively used as my portfolio site and these are my real projects I've worked on).

## FAQs

<details>
  <summary>How do I change the color on the <code>DisplacementSphere</code> (blobby rotating thing in the background).</summary>
  
  You'll need to edit the fragment shader. [Check out this issue for more details](https://github.com/HamishMW/portfolio/issues/19#issuecomment-870996615).
</details>

<details>
  <summary>How do I get the contact form to work?</summary>
  
  To get the contact form working create an AWS account and set up SES (Simple Email service). Then plug in your details into `.dev.vars.example` and rename it to `.dev.vars`. You'll also need to add these as enviroment variables in the Cloudflare dashboard for it to work in production. Or if you don't mind sending through gmail use [nodemailer](https://nodemailer.com/) instead.
</details>
