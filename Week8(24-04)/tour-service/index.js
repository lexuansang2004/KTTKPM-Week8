const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/tour_db';

mongoose.connect(MONGO_URI).then(() => console.log('Tour Service: MongoDB connected'));

const tourSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  destination: String,
  price: { type: Number, required: true },
  duration: String,
  availableSlots: { type: Number, required: true },
  imageUrl: String,
  createdAt: { type: Date, default: Date.now }
});

const Tour = mongoose.model('Tour', tourSchema);

// Seed demo tours
async function seedData() {
  const count = await Tour.countDocuments();
  if (count === 0) {
    await Tour.insertMany([
      {
        name: 'Hạ Long Bay Discovery',
        description: 'Khám phá vịnh Hạ Long huyền bí với hàng nghìn hòn đảo đá vôi.',
        destination: 'Quảng Ninh, Việt Nam',
        price: 2500000,
        duration: '3 ngày 2 đêm',
        availableSlots: 20,
        imageUrl: 'https://images.unsplash.com/photo-1528127269322-539801943592?w=800'
      },
      {
        name: 'Sapa Mountain Trek',
        description: 'Trekking qua các bản làng dân tộc thiểu số và ruộng bậc thang.',
        destination: 'Lào Cai, Việt Nam',
        price: 1800000,
        duration: '2 ngày 1 đêm',
        availableSlots: 15,
        imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'
      },
      {
        name: 'Hội An Heritage Tour',
        description: 'Dạo phố cổ Hội An, trải nghiệm văn hóa và ẩm thực đặc sắc.',
        destination: 'Quảng Nam, Việt Nam',
        price: 1200000,
        duration: '1 ngày',
        availableSlots: 30,
        imageUrl: 'https://images.unsplash.com/photo-1555400038-63f5ba517a47?w=800'
      },
      {
        name: 'Phú Quốc Island Escape',
        description: 'Nghỉ dưỡng tại đảo ngọc Phú Quốc với bãi biển trong xanh.',
        destination: 'Kiên Giang, Việt Nam',
        price: 3500000,
        duration: '4 ngày 3 đêm',
        availableSlots: 10,
        imageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800'
      },
      {
        name: 'Mekong Delta Experience',
        description: 'Xuôi dòng Mekong, thăm chợ nổi và vườn trái cây miền Tây.',
        destination: 'Cần Thơ, Việt Nam',
        price: 950000,
        duration: '1 ngày',
        availableSlots: 25,
        imageUrl: 'https://images.unsplash.com/photo-1568454537842-d933259bb258?w=800'
      }
    ]);
    console.log('Tour Service: Demo tours seeded');
  }
}
mongoose.connection.once('open', seedData);

// GET /tours
app.get('/tours', async (req, res) => {
  try {
    const tours = await Tour.find({ availableSlots: { $gt: 0 } });
    res.json(tours);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /tours/:id
app.get('/tours/:id', async (req, res) => {
  try {
    const tour = await Tour.findById(req.params.id);
    if (!tour) return res.status(404).json({ error: 'Tour not found' });
    res.json(tour);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /tours/:id/slots  (giảm slot khi booking thành công)
app.patch('/tours/:id/slots', async (req, res) => {
  try {
    const { delta } = req.body; // -1 để giảm, +1 để hoàn lại
    const tour = await Tour.findById(req.params.id);
    if (!tour) return res.status(404).json({ error: 'Tour not found' });
    if (tour.availableSlots + delta < 0) return res.status(400).json({ error: 'No available slots' });
    tour.availableSlots += delta;
    await tour.save();
    res.json({ availableSlots: tour.availableSlots });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 8082;
app.listen(PORT, () => console.log(`Tour Service running on port ${PORT}`));
