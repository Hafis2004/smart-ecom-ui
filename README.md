# SmartEcom UI

A React-based checkout frontend for the [smart-ecom](https://github.com/umamaheswarip24/smart-ecom) microservices project.

## Features

- 5-step checkout flow: **Shop → Cart → Discount → Payment → Confirm**
- Browse products with live cart sidebar
- Apply promo codes (`NEWYEAR` 20%, `SAVE10` 10%, `FLASH15` 15%)
- Card / UPI / Net Banking payment methods
- Microservice pipeline trace on the confirmation screen
- Toast notifications, loading states, responsive layout

## Quick Start

```bash
npm install
npm start
```

Runs on http://localhost:3000

## Connect to Real Backend

In `src/App.jsx`, the `API` object and four helper functions (`apiAddToCart`, `apiGetInventory`, `apiApplyDiscount`, `apiProcessPayment`) are the only places that need to change. Replace the mock implementations with real `fetch()` calls once your Docker services are running:

```bash
cd ../deploy
docker-compose up --build
```

| Service | URL |
|---|---|
| Cart Service | http://localhost:3001 |
| Payment Service | http://localhost:3002 |
| Inventory Service | http://localhost:3003 |
| Discount Function | http://localhost:3000 |
| RabbitMQ Dashboard | http://localhost:15672 |

## Project Structure

```
smart-ecom-ui/
├── public/
│   └── index.html
├── src/
│   ├── App.jsx       ← all pages & components
│   ├── App.css       ← all styles
│   ├── index.js      ← React entry point
│   └── index.css     ← global reset & variables
├── package.json
└── README.md
```
