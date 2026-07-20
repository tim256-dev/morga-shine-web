# Morga Shine Cleaners Ltd — Website + Admin Panel

A full company website (Home, About, Services, Pricing, Contact) with a working
admin panel for managing site content and admin users.

## What's inside

- **Public website**: Home, About, Services, Pricing, Contact (with a working
  contact form).
- **Admin panel** (`/admin/login`): edit company info, services, pricing,
  reviews, and manage other admin accounts — all without touching code.
- **Database**: SQLite (a single file, `data.sqlite`, created automatically the
  first time you run the app). No external database server needed.

## Requirements

- [Node.js](https://nodejs.org) version 18 or newer installed on your computer
  or server.

## Running it locally

1. Open a terminal in this folder.
2. Install dependencies (only needed once):
   ```
   npm install
   ```
3. Start the website:
   ```
   npm start
   ```
4. Open your browser to:
   - Website: http://localhost:3000
   - Admin panel: http://localhost:3000/admin/login

### Default admin login

```
Email:    admin@morgashine.com
Password: MorgaShine2026!
```

**Important:** Log in and change this password immediately (My Account →
Update Password), and/or create your own admin account and delete this
default one once you're set up.

## What admins can edit

Every admin account (whether "admin" or "superadmin") can edit:
- Company info: phone numbers, email, address, WhatsApp number, social links
- Homepage hero text, About page story & mission
- Services (add / edit / delete)
- Pricing plans (add / edit / delete)
- Client reviews (add / edit / delete)
- Their own password

Only a **superadmin** can additionally:
- Create new admin accounts
- Promote/demote admins
- Remove admin accounts

## Deploying it online

This is a standard Node.js + Express app, so it can be deployed to any Node
hosting provider, for example:
- **Render.com** (free tier available) — connect your repo, set start command
  to `npm start`.
- **Railway.app**
- A VPS (e.g. DigitalOcean, AWS Lightsail) running Node + a process manager
  like `pm2`.

Steps are generally:
1. Push this folder to a GitHub repository (or upload directly if the host
   allows it).
2. Set the start command to `npm start` and Node version to 18+.
3. The app will create `data.sqlite` automatically on first run — make sure
   your hosting plan persists files between deploys (most do for a small app
   like this), or attach a small persistent disk/volume if the platform
   supports it.
4. Once live, visit `yourdomain.com/admin/login` to manage content.

## Folder structure

```
morgashine/
├── server.js          → main app & all routes
├── db.js               → database setup + starter content
├── package.json
├── public/
│   ├── css/style.css
│   ├── js/main.js
│   └── images/         → logo + work photos
└── views/
    ├── index.ejs, about.ejs, services.ejs, pricing.ejs, contact.ejs
    ├── partials/header.ejs, footer.ejs
    └── admin/login.ejs, dashboard.ejs
```

## Notes

- Contact form submissions are currently logged to the server console. If you
  want them emailed to you or saved to a "Messages" tab in the admin panel,
  that's a quick addition — just ask.
- All images used (logo + work photos) are the ones you supplied.
