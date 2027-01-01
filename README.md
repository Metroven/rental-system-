# Dalali Rentals

A house rental web app for Tanzania, in Swahili and English. Renters find a place and talk to the owner; owners manage their houses, tenants and rent.

**Live site:** https://rental-system-opal.vercel.app

## Features

**For renters**
- Search by region, area, house type (room, apartment, house, hostel, hotel), price and number of rooms
- List and map views, and "Near me"
- Monthly rentals and short stays with booking requests
- Photo gallery, water and electricity details, and sharing on WhatsApp
- Messages with owners, saved houses and repair requests

**For owners**
- Add, edit and remove listings, with up to 8 photos each
- Set the exact location by GPS, map or Google Maps link
- Owner dashboard: vacant houses, rent collected this month and who owes
- Leases, rent records and receipts

**For admins**
- Manage listings and users, ban fraudulent listings and handle reports
- Verify owners
- Promote listings (shown first and labelled "Sponsored")

The app can also be installed on a phone's home screen.

## Built with

| Part | Technology | Hosting |
|---|---|---|
| `client/` | Next.js, React, TypeScript, Tailwind CSS | Vercel |
| `server/` | Node.js, Express, TypeScript, Prisma, Zod | Railway (root directory `/server`) |
| Database | PostgreSQL | Neon |
| Photos | Cloudinary | |

Maps use the Google Maps JavaScript API.

## Run it locally

You need Node.js, a PostgreSQL database and a Cloudinary account.

**1. Backend**

```bash
cd server
npm install
cp .env.example .env      # fill in your own values
npx prisma db push        # creates the tables
npm run dev               # http://localhost:4000
```

Check it at http://localhost:4000/health

**2. Frontend** (in a second terminal)

```bash
cd client
npm install
npm run dev               # http://localhost:3000
```

Optionally, create `client/.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_GOOGLE_MAPS_KEY=your-key
```

## Environment variables (backend)

| Name | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Long random text used to sign logins |
| `CLIENT_URL` | Address of the frontend |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Photo storage |
| `LISTING_MODERATION` | `true` makes new listings wait for admin approval |
| `RESEND_API_KEY`, `MAIL_FROM` | Optional email alerts |

Never commit `.env` files.

## Demo data

`SEED_PASSWORD="a-long-password-of-your-own" npm run db:seed` (in `server/`) adds demo accounts and houses for local testing. Do not run it on a live database.
