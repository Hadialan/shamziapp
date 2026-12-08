# Shamzi Tours & Travels – full-stack site

React (Vite) frontend + Node/Express API. Data is stored in `server/data.json` (created on first run).

## Run (development)
    cd server && npm install && npm run dev        # API on :5000
    cd client && npm install && npm run dev        # site on :5173  (admin: /admin)

## Run (production, single server)
    cd client && npm install && npm run build
    cd ../server && npm install
    ADMIN_USER=you ADMIN_PASS='strong-pass' JWT_SECRET='long-random' npm start

Set `ADMIN_USER`, `ADMIN_PASS`, and a securely generated `JWT_SECRET` before starting the server. The server will not start if any of these are missing. Never commit your `.env` file or `server/data.json`; both may contain sensitive information.

## Admin (/admin)
- Enquiries: view, set status (new/contacted/booked/closed), delete
- Destinations: add, edit name/image URL, delete (shows on the public site instantly)
- Site settings: hero title/text, contact phone/email

## GitHub Pages
The GitHub Actions workflow builds and publishes the client at `https://hadialan.github.io/shamziapp/`. Its default destinations are included in the static build; API-backed admin and enquiry features require the Express server to be deployed separately.
