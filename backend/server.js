const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use('/api/auth', cors());
app.use('/api/admin', require('./routes/admin'));
app.use('/api/payments/razorpay-test/webhook', require('./routes/orders').razorpayWebhook);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/stock', require('./routes/orders').publicStock);
app.use('/api/catalog', require('./routes/catalog').publicCatalog);

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Backend is running' });
});

// Start Server
app.listen(PORT, process.env.HOST, () => {
  console.log(`Server is running on port ${PORT}`);
});
