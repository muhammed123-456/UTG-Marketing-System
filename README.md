# UTG Marketplace frontend

## Run it
Open the `frontend` folder in VS Code, right-click `index.html`, choose "Open with Live Server".

## Demo accounts (mock mode only)
- seller@utg.test or buyer@utg.test, with any password of 8+ characters.
Mock mode does not check passwords.

## Connect the backend
In `js/config.js` set `USE_MOCK: false`.

## Agree these with the backend developer
- Login and register return `data: { token, user }`.
- Token is sent as `Authorization: Bearer <token>`.
- `GET /api/products/:id` includes `seller: { fullName, phone }`.
- Create and update accept multipart form data; photos use the field `images`.
- Status changes are sent as JSON to `PUT /api/products/:id`.
- Search parameters: `q`, `category`, `minPrice`, `maxPrice`, `sort` (newest, price_asc, price_desc).
- Reset link: `auth/reset-password.html?token=...`
- Define `/products/search` before `/products/:id` in Express.
- Categories are listed in `js/config.js`; there is no categories endpoint yet.
- Search also takes `status`: empty (available only), RESERVED, SOLD or ALL.
- Edit sends `keepImages` (JSON array of image URLs to keep); new `images` are added to these.
