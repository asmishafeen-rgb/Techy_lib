# Liberty Footwear

A local MERN billing and customer management application for Liberty Footwear.

The app opens directly to Billing without an administrator login. The API binds only to `127.0.0.1`, so it is intended for use on this shop computer only. Anyone with access to the computer can use the app and its customer, inventory, and billing data.

Billing supports manual customer details and manual product rows; confirming a bill stores the customer and bill details locally and updates customer purchase history. Manual bill rows are saved as bill snapshots and do not adjust inventory stock. Products may have an optional image URL, and Settings controls the festive offer shown on the Dashboard. Dashboard sample footwear art and prices are illustrative only; they are not inventory records or billable products.

## Run locally

Requirements: Node.js 18+, MongoDB Community Server.

1. Start MongoDB locally.
2. Configure `backend/.env` if needed.
3. Install dependencies:
   - `cd frontend && npm install`
   - `cd ../backend && npm install`
4. Start the API: `cd backend && npm start`
5. Start the web app: `cd frontend && npm run dev`
6. Open `http://localhost:5173`

