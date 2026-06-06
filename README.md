# Cloud Kitchen Ledger API

This is a lightweight REST API built with Node.js and Express for a cloud kitchen aggregator platform. It handles user wallets, processes restaurant webhooks to deduct payments safely, and maintains a transaction ledger using integer arithmetic for currency to avoid floating-point inaccuracies.

## Tech Stack
- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** In-memory store (volatile on server restart)

---

## Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed.

### Setup and Running
1. Clone the repository and navigate into the project directory:
   ```bash
   cd zenvio-cloud-kitchen
   ```
2. Install the dependencies:
   ```bash
   npm install
   ```
3. Start the server:
   ```bash
   npm start
   ```
   The server will start running at `http://localhost:3000`.

---

## API Documentation & Testing Guide

You can test these endpoints using tools like **Postman** or **cURL** (Command Line).

### Task 1: The Wallet System

#### 1. Get Wallet Balance
Retrieve the current balance for a user. If the user does not exist in memory yet, they are initialized with a balance of `0`.

- **Endpoint:** `GET /api/wallet/balance/:userId`
- **cURL Example (Bash/macOS/Linux):**
  ```bash
  curl -X GET http://localhost:3000/api/wallet/balance/user_789
  ```
- **cURL Example (Windows PowerShell):**
  ```powershell
  Invoke-RestMethod -Uri "http://localhost:3000/api/wallet/balance/user_789" -Method Get
  ```
- **Expected Response (200 OK):**
  ```json
  {
    "userId": "user_789",
    "balance_inr": 0,
    "balance_paise": 0
  }
  ```

#### 2. Top-Up Wallet
Add funds to a user's wallet. Amounts are sent in INR (rupees) but converted and stored as integer Paise backend to avoid floating-point math issues.

- **Endpoint:** `POST /api/wallet/topup`
- **Headers:** `Content-Type: application/json`
- **cURL Example (Bash/macOS/Linux):**
  ```bash
  curl -X POST http://localhost:3000/api/wallet/topup \
       -H "Content-Type: application/json" \
       -d '{"userId": "user_789", "amount_inr": 800}'
  ```
- **cURL Example (Windows PowerShell):**
  ```powershell
  Invoke-RestMethod -Uri "http://localhost:3000/api/wallet/topup" \
                    -Method Post \
                    -ContentType "application/json" \
                    -Body '{"userId": "user_789", "amount_inr": 800}'
  ```
- **Expected Response (200 OK):**
  ```json
  {
    "message": "Top-up successful",
    "new_balance_inr": 800
  }
  ```

---

### Task 2: Restaurant POS Webhook
Receives webhooks from partner restaurants when food is packed and ready. Calculates the subtotal, adds a flat ₹40 late-night delivery fee, and deducts the total from the user's wallet.

- **Endpoint:** `POST /api/webhooks/kitchen/order-ready`
- **Headers:** `Content-Type: application/json`
- **cURL Example (Bash/macOS/Linux):**
  ```bash
  curl -X POST http://localhost:3000/api/webhooks/kitchen/order-ready \
       -H "Content-Type: application/json" \
       -d '{
         "order_id": "ORD-112233",
         "customer_id": "user_789",
         "items": [
           { "name": "Schezwan Momos", "price_inr": 150, "quantity": 2 },
           { "name": "Kadhai Paneer", "price_inr": 280, "quantity": 1 }
         ],
         "restaurant_status": "PACKED"
       }'
  ```
- **cURL Example (Windows PowerShell):**
  ```powershell
  Invoke-RestMethod -Uri "http://localhost:3000/api/webhooks/kitchen/order-ready" \
                    -Method Post \
                    -ContentType "application/json" \
                    -Body '{"order_id": "ORD-112233", "customer_id": "user_789", "items": [{"name": "Schezwan Momos", "price_inr": 150, "quantity": 2}, {"name": "Kadhai Paneer", "price_inr": 280, "quantity": 1}], "restaurant_status": "PACKED"}'
  ```
- **Expected Response (200 OK):**
  ```json
  {
    "message": "Payment processed successfully",
    "order_id": "ORD-112233",
    "charged_inr": 620,
    "remaining_balance_inr": 180
  }
  ```

#### Error Handling (Edge Case - Insufficient Balance)
If the user's wallet doesn't cover the total order amount (including the ₹40 delivery fee):
- **Expected Response (402 Payment Required):**
  ```json
  {
    "error": "Insufficient wallet balance",
    "required_inr": 620,
    "available_inr": 0
  }
  ```

---

### Task 3: The Order Ledger
Every time money goes in (Top-up) or out (Webhook deduction), a transaction record is pushed to an in-memory ledger array (`ledger` in `store.js`).

Each transaction object in the ledger contains:
- `userId` (String)
- `amount_paise` (Integer Paise representation of the amount)
- `type` (`CREDIT` or `DEBIT`)
- `timestamp` (ISO String format)
- `order_id` (Only for `DEBIT` webhook transactions)

