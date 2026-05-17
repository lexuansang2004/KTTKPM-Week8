const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/payment_db';

mongoose.connect(MONGO_URI).then(() => console.log('Payment Service: MongoDB connected'));

const paymentSchema = new mongoose.Schema({
  bookingId: { type: String, required: true },
  userId: { type: String, required: true },
  amount: { type: Number, required: true },
  status: { type: String, enum: ['success', 'failed'], required: true },
  transactionId: String,
  method: { type: String, default: 'MOCK_GATEWAY' },
  createdAt: { type: Date, default: Date.now }
});

const Payment = mongoose.model('Payment', paymentSchema);

// POST /payments
app.post('/payments', async (req, res) => {
  try {
    const { bookingId, userId, amount } = req.body;
    if (!bookingId || !userId || !amount) {
      return res.status(400).json({ error: 'bookingId, userId and amount required' });
    }

    // Giả lập cổng thanh toán: 80% thành công, 20% thất bại
    const isSuccess = Math.random() < 0.8;
    const transactionId = 'TXN-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6).toUpperCase();

    // Delay giả lập xử lý thanh toán
    await new Promise(resolve => setTimeout(resolve, 500));

    const payment = await Payment.create({
      bookingId,
      userId,
      amount,
      status: isSuccess ? 'success' : 'failed',
      transactionId,
      method: 'MOCK_GATEWAY'
    });

    if (isSuccess) {
      res.json({ success: true, payment });
    } else {
      res.status(402).json({ success: false, payment, error: 'Payment declined by gateway' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /payments/:id
app.get('/payments/:id', async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) return res.status(404).json({ error: 'Payment not found' });
    res.json(payment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /payments/booking/:bookingId
app.get('/payments/booking/:bookingId', async (req, res) => {
  try {
    const payment = await Payment.findOne({ bookingId: req.params.bookingId });
    if (!payment) return res.status(404).json({ error: 'Payment not found' });
    res.json(payment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 8084;
app.listen(PORT, () => console.log(`Payment Service running on port ${PORT}`));
