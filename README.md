# Taggi: House Rental Management System

Two parts: `server/` (API) and `client/` (Next.js app). Run both at the same time, in two terminals.

## Run the frontend (step 2)

```bash
cd client
npm install
copy .env.local.example .env.local     # Mac/Linux: cp
# edit .env.local and paste your Google Maps key after NEXT_PUBLIC_GOOGLE_MAPS_KEY=
npm run dev                             # http://localhost:3000
```

Screens: Ingia (/login, /register), Nyumbani (/), Maelezo Nyumba (/properties/[id]), Ongeza Nyumba (/owner/properties/new, owners only), Profaili (/profile). Language switch SW/EN is in the page header.
Restart `npm run dev` after editing `.env.local`.

---

## Backend (step 1)

**Backend API** (Node.js, Express, TypeScript, Prisma, PostgreSQL).

## Setup

```bash
cd server
npm install
cp .env.example .env        # then edit DATABASE_URL, JWT_SECRET, CLOUDINARY_*
npx prisma migrate dev --name init
npm run db:seed             # demo accounts and 6 houses
npm run dev                 # http://localhost:4000
```

Check it runs: open http://localhost:4000/health

Demo accounts (password `Password123!`):

| Role   | Login                 |
|--------|-----------------------|
| Admin  | admin@taggi.test      |
| Owner  | owner@taggi.test      |
| Client | asha@taggi.test       |

Phone numbers also work for login, in any format (0712 345 678, +255712345678).

## What is built in this step

| Client screen | Endpoints |
|---|---|
| Ingia (login) | `POST /api/v1/auth/register`, `/auth/login`, `/auth/logout`, `GET /auth/me` |
| Nyumbani (home, search) | `GET /api/v1/properties?q=&type=&area=&minPrice=&maxPrice=&rooms=&page=&limit=` (map bounds: `north,south,east,west`) |
| Maelezo Nyumba (details) | `GET /properties/:id` (owner phone shown only when logged in), `POST /inquiries` (Wasiliana na Mmiliki), `POST/DELETE /favorites/:propertyId` |
| Ongeza Nyumba (add house) | `POST /properties`, `POST /properties/:id/images` (field `images`, up to 8), `PUT/DELETE /properties/:id` |
| Profaili (profile) | `GET/PUT /users/me`, `POST /users/me/avatar`, `GET /properties/mine` (Nyumba Zangu), `GET /favorites` (Imehifadhiwa) |
| Owner / Admin | `GET /inquiries/received`, `PATCH /properties/:id/status` (admin approve or hide) |

Set `LISTING_MODERATION=true` in `.env` if new houses from owners should wait for admin approval.

## Quick test (curl)

```bash
# login as owner and keep the cookie
curl -c jar.txt -X POST localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"identifier":"owner@taggi.test","password":"Password123!"}'

# search
curl "localhost:4000/api/v1/properties?q=sinza&maxPrice=300000"

# add a house
curl -b jar.txt -X POST localhost:4000/api/v1/properties \
  -H "Content-Type: application/json" \
  -d '{"title":"Chumba Mbezi","description":"Chumba safi chenye maji","type":"ROOM","rooms":1,"rent":90000,"address":"Mbezi Luis","city":"Dar es Salaam","area":"Mbezi","lat":-6.7298,"lng":39.1486}'
```

## Next steps
1. Bookings and leases
2. Admin and owner dashboards and reports
3. Next.js frontend: the five Taggi screens, Swahili/English, Google Maps
