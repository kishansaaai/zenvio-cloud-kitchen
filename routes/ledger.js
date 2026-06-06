const express = require('express');
const router = express.Router();
const { ledger } = require('../store');

router.get('/:userId', (req, res) => {
  const { userId } = req.params;
  const userLedger = ledger.filter(tx => tx.userId === userId);
  res.json({ userId, transactions: userLedger });
});

module.exports = router;
