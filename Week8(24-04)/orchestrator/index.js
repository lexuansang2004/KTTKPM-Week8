const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// ─── Service URLs (override via .env for LAN deployment) ──────────────────────
const SERVICES = {
  USER:    process.env.USER_SERVICE_URL    || 'http://localhost:8081',
  TOUR:    process.env.TOUR_SERVICE_URL    || 'http://localhost:8082',
  BOOKING: process.env.BOOKING_SERVICE_URL || 'http://localhost:8083',
  PAYMENT: process.env.PAYMENT_SERVICE_URL || 'http://localhost:8084',
};

// ─── Health check ──────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'Orchestrator', services: SERVICES });
});

// ─── Proxy: GET /tours (Orchestrator forwards to Tour Service) ─────────────────
app.get('/tours', async (req, res) => {
  try {
    const { data } = await axios.get(`${SERVICES.TOUR}/tours`);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Cannot reach Tour Service', detail: err.message });
  }
});

app.get('/tours/:id', async (req, res) => {
  try {
    const { data } = await axios.get(`${SERVICES.TOUR}/tours/${req.params.id}`);
    res.json(data);
  } catch (err) {
    const status = err.response?.status || 500;
    res.status(status).json({ error: 'Tour not found', detail: err.message });
  }
});

// ─── Auth: POST /login (proxy to User Service) ────────────────────────────────
app.post('/login', async (req, res) => {
  try {
    const { data } = await axios.post(`${SERVICES.USER}/login`, req.body);
    res.json(data);
  } catch (err) {
    const status = err.response?.status || 500;
    res.status(status).json(err.response?.data || { error: err.message });
  }
});

// ─── Auth: POST /register (proxy to User Service) ─────────────────────────────
app.post('/register', async (req, res) => {
  try {
    const { data } = await axios.post(`${SERVICES.USER}/register`, req.body);
    res.status(201).json(data);
  } catch (err) {
    const status = err.response?.status || 500;
    res.status(status).json(err.response?.data || { error: err.message });
  }
});

// ─── MAIN ORCHESTRATION: POST /book-tour ──────────────────────────────────────
//
// Flow:
//   1. Validate user token  (User Service)
//   2. Fetch tour info      (Tour Service)
//   3. Create pending booking (Booking Service)
//   4. Deduct tour slot       (Tour Service)
//   5. Process payment        (Payment Service)
//   6. Update booking status  (Booking Service)
//   6b. If payment failed → restore slot + mark booking failed
//
app.post('/book-tour', async (req, res) => {
  const { tourId } = req.body;
  const authHeader = req.headers.authorization;

  // ── Step 0: Basic validation ────────────────────────────────────────────────
  if (!tourId) return res.status(400).json({ error: 'tourId is required' });
  if (!authHeader) return res.status(401).json({ error: 'Authorization header required' });

  let user, tour, booking;

  try {
    // ── Step 1: Validate user via token ──────────────────────────────────────
    console.log('[Orchestrator] Step 1: Validating user...');
    const userRes = await axios.get(`${SERVICES.USER}/validate`, {
      headers: { Authorization: authHeader }
    });
    user = userRes.data.user;
    console.log(`[Orchestrator] ✓ User validated: ${user.name} (${user.id})`);

    // ── Step 2: Fetch tour info & check availability ──────────────────────────
    console.log('[Orchestrator] Step 2: Fetching tour info...');
    const tourRes = await axios.get(`${SERVICES.TOUR}/tours/${tourId}`);
    tour = tourRes.data;
    if (tour.availableSlots <= 0) {
      return res.status(400).json({ error: 'Tour is fully booked' });
    }
    console.log(`[Orchestrator] ✓ Tour found: ${tour.name} - ${tour.price.toLocaleString('vi-VN')}đ`);

    // ── Step 3: Create pending booking ───────────────────────────────────────
    console.log('[Orchestrator] Step 3: Creating pending booking...');
    const bookingRes = await axios.post(`${SERVICES.BOOKING}/bookings`, {
      userId: user.id,
      tourId: tour._id,
      tourName: tour.name,
      userName: user.name,
      price: tour.price
    });
    booking = bookingRes.data;
    console.log(`[Orchestrator] ✓ Booking created: ${booking._id} [pending]`);

    // ── Step 4: Reserve tour slot ─────────────────────────────────────────────
    console.log('[Orchestrator] Step 4: Reserving tour slot...');
    await axios.patch(`${SERVICES.TOUR}/tours/${tourId}/slots`, { delta: -1 });
    console.log('[Orchestrator] ✓ Slot reserved');

    // ── Step 5: Process payment ───────────────────────────────────────────────
    console.log('[Orchestrator] Step 5: Processing payment...');
    let paymentSuccess = false;
    let payment = null;

    try {
      const paymentRes = await axios.post(`${SERVICES.PAYMENT}/payments`, {
        bookingId: booking._id,
        userId: user.id,
        amount: tour.price
      });
      payment = paymentRes.data.payment;
      paymentSuccess = true;
      console.log(`[Orchestrator] ✓ Payment successful: ${payment.transactionId}`);
    } catch (paymentErr) {
      payment = paymentErr.response?.data?.payment;
      console.log('[Orchestrator] ✗ Payment failed');
    }

    // ── Step 6: Update booking status ─────────────────────────────────────────
    console.log('[Orchestrator] Step 6: Updating booking status...');
    if (paymentSuccess) {
      await axios.patch(`${SERVICES.BOOKING}/bookings/${booking._id}/status`, {
        status: 'confirmed',
        paymentId: payment?._id
      });
      console.log('[Orchestrator] ✓ Booking confirmed');

      return res.json({
        success: true,
        message: 'Đặt tour thành công! Chúc bạn có chuyến đi vui vẻ 🎉',
        booking: { ...booking, status: 'confirmed' },
        payment,
        tour: { name: tour.name, destination: tour.destination, price: tour.price, duration: tour.duration },
        user: { name: user.name, email: user.email }
      });
    } else {
      // Rollback: restore slot + mark booking failed
      await axios.patch(`${SERVICES.TOUR}/tours/${tourId}/slots`, { delta: +1 });
      await axios.patch(`${SERVICES.BOOKING}/bookings/${booking._id}/status`, {
        status: 'failed',
        paymentId: payment?._id
      });
      console.log('[Orchestrator] ✓ Rollback complete');

      return res.status(402).json({
        success: false,
        message: 'Thanh toán thất bại. Vui lòng thử lại.',
        booking: { ...booking, status: 'failed' },
        payment
      });
    }
  } catch (err) {
    console.error('[Orchestrator] ERROR:', err.message);
    // Attempt booking rollback if booking was created
    if (booking) {
      try {
        await axios.patch(`${SERVICES.BOOKING}/bookings/${booking._id}/status`, { status: 'cancelled' });
      } catch (_) {}
    }
    const status = err.response?.status || 500;
    res.status(status).json({
      success: false,
      error: err.response?.data?.error || err.message
    });
  }
});

// ─── User bookings history ─────────────────────────────────────────────────────
app.get('/my-bookings', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'Authorization required' });

    const userRes = await axios.get(`${SERVICES.USER}/validate`, {
      headers: { Authorization: authHeader }
    });
    const user = userRes.data.user;

    const { data } = await axios.get(`${SERVICES.BOOKING}/bookings/user/${user.id}`);
    res.json(data);
  } catch (err) {
    const status = err.response?.status || 500;
    res.status(status).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`\n🎯 Orchestrator Service running on port ${PORT}`);
  console.log('📡 Connected services:');
  Object.entries(SERVICES).forEach(([k, v]) => console.log(`   ${k}: ${v}`));
  console.log('');
});
