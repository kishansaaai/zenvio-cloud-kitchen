const express = require('express');
const app = express();

app.use(express.json());

app.use('/api/wallet', require('./routes/wallet'));
app.use('/api/webhooks', require('./routes/webhook'));
app.use('/api/ledger', require('./routes/ledger'));

const PORT = 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
