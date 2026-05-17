# ✈️ Travel Booking System – Orchestration-Driven SOA

## Kiến trúc

```
Frontend (React :3000)
    │
    ▼
Orchestrator (:8080)  ◄── Trung tâm điều phối
    ├── User Service    (:8081)  + MongoDB user_db
    ├── Tour Service    (:8082)  + MongoDB tour_db
    ├── Booking Service (:8083)  + MongoDB booking_db
    └── Payment Service (:8084)  + MongoDB payment_db
```

## Cách chạy

### 🐳 Option 1: Docker Compose (Khuyến nghị)

```bash
docker-compose up --build
```

Truy cập: http://localhost:3000

---

### 💻 Option 2: Thủ công (LAN – mỗi người 1 máy)

**Yêu cầu:** Node.js 18+, MongoDB đang chạy

#### Người 3 – User Service (máy 192.168.1.11)
```bash
cd user-service
npm install
MONGO_URI=mongodb://192.168.1.10:27017/user_db PORT=8081 npm start
```

#### Người 4 – Tour Service (máy 192.168.1.12)
```bash
cd tour-service
npm install
MONGO_URI=mongodb://192.168.1.10:27017/tour_db PORT=8082 npm start
```

#### Người 5 – Booking Service (máy 192.168.1.13)
```bash
cd booking-service
npm install
MONGO_URI=mongodb://192.168.1.10:27017/booking_db PORT=8083 npm start
```

#### Người 5 – Payment Service (máy 192.168.1.14)
```bash
cd payment-service
npm install
MONGO_URI=mongodb://192.168.1.10:27017/payment_db PORT=8084 npm start
```

#### Người 2 – Orchestrator (máy 192.168.1.10)
```bash
cd orchestrator
npm install
USER_SERVICE_URL=http://192.168.1.11:8081 \
TOUR_SERVICE_URL=http://192.168.1.12:8082 \
BOOKING_SERVICE_URL=http://192.168.1.13:8083 \
PAYMENT_SERVICE_URL=http://192.168.1.14:8084 \
PORT=8080 npm start
```

#### Người 1 – Frontend (máy 192.168.1.15)
```bash
cd frontend
npm install
# Sửa dòng const API trong App.jsx thành:
# const API = "http://192.168.1.10:8080";
npm start
```

---

## API Endpoints

### Orchestrator (8080) – Frontend chỉ gọi đây
| Method | Path | Mô tả |
|--------|------|--------|
| POST | /login | Đăng nhập |
| POST | /register | Đăng ký |
| GET | /tours | Danh sách tour |
| GET | /tours/:id | Chi tiết tour |
| POST | /book-tour | **Đặt tour (main flow)** |
| GET | /my-bookings | Lịch sử đặt của tôi |
| GET | /health | Kiểm tra trạng thái |

### Flow đặt tour (POST /book-tour)
```
1. Validate JWT token  → User Service
2. Lấy thông tin tour  → Tour Service
3. Tạo pending booking → Booking Service
4. Trừ slot tour       → Tour Service
5. Xử lý thanh toán   → Payment Service (80% thành công)
6. Cập nhật booking    → Booking Service (confirmed / failed)
   └── Nếu fail: hoàn lại slot + đánh dấu booking failed
```

## Tài khoản demo
- Email: `demo@travel.com`
- Password: `123456`
