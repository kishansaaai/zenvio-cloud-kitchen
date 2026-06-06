const express = require('express');
const router = express.Router();
const { users, ledger } = require('../store');

const DELIVERY_FEE_PAISE = 4000;
const processedOrders = new Set();

router.post('/kitchen/order-ready', (req, res) => {
  const { order_id, customer_id, items, restaurant_status } = req.body;

  if (!order_id || !customer_id || !items || !restaurant_status) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (restaurant_status !== 'PACKED') {
    return res.status(400).json({ error: 'Order is not packed yet' });
  }

  // Prevent double deduction by checking if order has already been processed
  if (processedOrders.has(order_id)) {
    return res.status(200).json({ message: 'Order already processed' });
  }

  const subtotalPaise = items.reduce((sum, item) => {
    return sum + Math.round(item.price_inr * 100) * item.quantity;
  }, 0);

  const totalPaise = subtotalPaise + DELIVERY_FEE_PAISE;

  if (!users[customer_id]) users[customer_id] = { balancePaise: 0 };

  if (users[customer_id].balancePaise < totalPaise) {
    return res.status(402).json({
      error: 'Insufficient wallet balance',
      required_inr: totalPaise / 100,
      available_inr: users[customer_id].balancePaise / 100,
    });
  }

  users[customer_id].balancePaise -= totalPaise;
  processedOrders.add(order_id);

  ledger.push({
    userId: customer_id,
    order_id,
    amount_paise: totalPaise,
    type: 'DEBIT',
    timestamp: new Date().toISOString(),
  });

  res.json({
    message: 'Payment processed successfully',
    order_id,
    charged_inr: totalPaise / 100,
    remaining_balance_inr: users[customer_id].balancePaise / 100,
  });
});

module.exports = router;
