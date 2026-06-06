const express = require('express');
const router = express.Router();
const { users, ledger } = require('../store');

router.get('/balance/:userId', (req, res) => {
  const { userId } = req.params;

  if (!users[userId]) {
    users[userId] = { balancePaise: 0 };
  }

  res.json({
    userId,
    balance_inr: users[userId].balancePaise / 100,
    balance_paise: users[userId].balancePaise,
  });
});

router.post('/topup', (req, res) => {
  const { userId, amount_inr } = req.body;

  if (!userId || amount_inr == null || amount_inr <= 0) {
    return res.status(400).json({ error: 'userId and a positive amount_inr are required' });
  }

  const amountPaise = Math.round(amount_inr * 100);

  if (!users[userId]) users[userId] = { balancePaise: 0 };
  users[userId].balancePaise += amountPaise;

  ledger.push({
    userId,
    amount_paise: amountPaise,
    type: 'CREDIT',
    timestamp: new Date().toISOString(),
  });

  res.json({
    message: 'Top-up successful',
    new_balance_inr: users[userId].balancePaise / 100,
  });
});

module.exports = router;
