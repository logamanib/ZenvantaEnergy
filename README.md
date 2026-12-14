# Zenvanta Sustainable Energy Solutions Pvt Ltd — Website

A modern, responsive company website with Home, About Us, Services and Contact Us tabs.
It has no dependencies beyond Node.js (v18 or later).

## Run
```
npm start
```
Then open http://localhost:3000

## Contact enquiries
- The Contact Us form collects **Name, Email ID, Phone Number**, plus an optional service and message.
- Submissions are validated in the browser and on the server, then saved to `data/contacts.json`.
- To view them, open http://localhost:3000/admin.html (it also has a CSV download).
  The admin data is only served to this machine (localhost). For remote access, set an
  `ADMIN_KEY` environment variable and send it as the `x-admin-key` header.

## Deploy on Netlify
`netlify.toml` tells Netlify to publish the `public` folder (no build step).
On Netlify, `server.js` is not used: contact enquiries are collected by **Netlify Forms**.
1. Netlify → Add new site → Import from GitHub → pick this repo (if it isn't listed, use
   "Configure the Netlify app on GitHub" and give it access to the repository).
2. After the first deploy: Site configuration → Forms → **Enable form detection**, then redeploy.
3. Enquiries appear under **Forms → contact**. Add an email notification there to get each one by email.

## Structure
- `server.js` — Node HTTP server (static files + `/api/contact`, `/api/contacts`)
- `public/index.html` — the site (tabbed sections)
- `public/css/style.css`, `public/js/main.js` — styles and behaviour
- `public/admin.html` — enquiries viewer

## Before going live
Replace the placeholder headline statistics (500+ projects, 12 MW, 98%) in
`public/index.html` with real figures.
