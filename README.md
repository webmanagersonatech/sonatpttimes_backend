# TPT Times – Backend

Node.js + TypeScript + Express + **MongoDB (Mongoose)**, organised in the same
module layout as the CRM/LOS backend.

```
tpt-backend/
├─ server.js                 # entry (ts-node/register -> src/app.ts)
├─ src/
│  ├─ app.ts                 # express app, CORS, routes, /uploads static
│  ├─ config/                # env.ts, db.ts, uploads.ts
│  ├─ middlewares/           # auth.ts (JWT protect), upload.ts (multer), logger.ts
│  ├─ utils/                 # date, pagination, counter (auto-increment)
│  ├─ scripts/seed-admin.ts  # creates the first admin
│  └─ modules/
│     ├─ auth/               # model, controller, routes, sanitize (Joi)
│     ├─ circular/           # model, controller, routes, sanitize
│     ├─ birthday-wishes/      # model, controller, routes, sanitize
│     └─ work-anniversaries/   # model, controller, routes, sanitize
└─ uploads/                  # circulars/, circulars/attachments/, birthday-wishes/, work-anniversaries/
```

## Run

```bash
npm install
# edit .env  (MONGO_URI, JWT_SECRET, FRONTEND_URL, ADMIN_*)
npm run seed:admin     # first admin (registration needs a logged-in admin)
npm run dev            # http://localhost:4000
```

`npm run typecheck` runs `tsc --noEmit`.

## API  (`/api`)

| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/auth/login` | – | `{ email, password }` -> `{ token, user }` |
| POST | `/auth/register` | ✔ | add another admin |
| GET | `/auth/profile` | ✔ | |
| PUT | `/auth/update-profile` | ✔ | username / email / password |
| DELETE | `/auth/me` | ✔ | last admin cannot be deleted |
| GET | `/circular/latest` | – | active only (`endDate >= today`), `?page&limit` |
| GET | `/circular` | – | `?search&startDate&endDate&page&limit` (all circulars) |
| GET | `/circular/archive/years` | – | `[{ year, months:[{id,name}] }]` |
| GET | `/circular/archive` | – | `?year&month[&day][&search][&page&limit]` |
| GET | `/circular/admin` | ✔ | same filters as `/circular` |
| GET | `/circular/:id` | ✔ | |
| POST | `/circular` | ✔ | multipart: `title, department, date, endDate, circularFile, attachments[]` |
| PUT | `/circular/:id` | ✔ | multipart, all fields optional |
| DELETE | `/circular/:id` | ✔ | also deletes its files |
| POST | `/circular/:id/attachments` | ✔ | multipart `attachments[]` |
| DELETE | `/circular/:id/attachments/:attachmentId` | ✔ | |
| GET | `/birthday-wishes/today` | – | everyone whose birthday is today (all, no paging) -> `{ data, date }` |
| GET | `/birthday-wishes` | – | `?search&startDate&endDate&page&limit` |
| GET | `/birthday-wishes/admin` | ✔ | same filters |
| GET | `/birthday-wishes/:id` | ✔ | |
| POST | `/birthday-wishes` | ✔ | multipart: `name, department, date` + optional `cakePhoto` (image) |
| PUT | `/birthday-wishes/:id` | ✔ | add/replace `cakePhoto` later, or send `removePhoto=true` |
| DELETE | `/birthday-wishes/:id` | ✔ | also deletes the photo |

| GET | `/work-anniversaries/today` | – | everyone celebrating today (all, no paging) -> `{ data, date }` |
| GET | `/work-anniversaries` | – | `?search&startDate&endDate&page&limit` |
| GET | `/work-anniversaries/admin` | ✔ | same filters |
| GET | `/work-anniversaries/:id` | ✔ | |
| POST | `/work-anniversaries` | ✔ | multipart: `name, department, date` + optional `years` (1-60) and `photo` (image) |
| PUT | `/work-anniversaries/:id` | ✔ | add/replace `photo` later, `removePhoto=true`, or `years=` (empty) to clear years |
| DELETE | `/work-anniversaries/:id` | ✔ | also deletes the photo |

Lists return `{ success, message, data, pagination:{ totalItems, totalPages, currentPage, pageSize } }`.
Uploaded files are served at `/uploads/circulars/…`, `/uploads/circulars/attachments/…`, `/uploads/birthday-wishes/…` (cake photos).
Dates are `YYYY-MM-DD` strings.

## Moving over from the old MySQL/Express app

* Copy the old `uploads/circulars` and `uploads/circulars/attachments` folders into this project's `uploads/`.
* Birthday Bash (poster upload) was replaced by **Birthday Wishes**: name, department, birthday date and an
  optional cake photo. Old birthday posters are not carried over.
* Table -> collection: `circulars` -> `circulars` (`circular_file` -> `circularFile`,
  `end_date` -> `endDate`, `circular_id` -> `circularId`), `circular_attachments` -> embedded
  `attachments[]`, `authentications` -> `users`. Birthday wishes live in `birthdaywishes`.
* New circular numbers come from an atomic counter (`counters` collection, key `circular`).
  If you import old rows, set that counter's `seq` to the highest old circular id.
