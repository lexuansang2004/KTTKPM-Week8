const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/booking_db';

mongoose.connect(MONGO_URI).then(() => console.log('Booking Service: MongoDB connected'));

const bookingSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  tourId: { type: String, required: true },
  tourName: String,
  userName: String,
  price: Number,
  status: { type: String, enum: ['pending', 'confirmed', 'cancelled', 'failed'], default: 'pending' },
  paymentId: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const Booking = mongoose.model('Booking', bookingSchema);

// POST /bookings
app.post('/bookings', async (req, res) => {
  try {
    const { userId, tourId, tourName, userName, price } = req.body;
    if (!userId || !tourId) return res.status(400).json({ error: 'userId and tourId required' });

    const booking = await Booking.create({
      userId, tourId, tourName, userName, price, status: 'pending'
    });
    res.status(201).json(booking);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /bookings/:id
app.get('/bookings/:id', async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    res.json(booking);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /bookings/user/:userId
app.get('/bookings/user/:userId', async (req, res) => {
  try {
    const bookings = await Booking.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /bookings/:id/status
app.patch('/bookings/:id/status', async (req, res) => {
  try {
    const { status, paymentId } = req.body;
    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { status, paymentId, updatedAt: new Date() },
      { new: true }
    );
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    res.json(booking);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 8083;
app.listen(PORT, () => console.log(`Booking Service running on port ${PORT}`));
