import { useState, useEffect, useCallback } from "react";

const API = "http://172.28.66.71:8080"; // Orchestrator

// ── Helpers ──────────────────────────────────────────────────────────────────
const apiFetch = async (path, options = {}, token = null) => {
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, { ...options, headers: { ...headers, ...options.headers } });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
};

const fmt = (n) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);

// ── Components ────────────────────────────────────────────────────────────────
function Toast({ msg, type, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 4000); return () => clearTimeout(t); }, [onClose]);
  const bg = type === "success" ? "#22c55e" : type === "error" ? "#ef4444" : "#3b82f6";
  return (
    <div style={{
      position: "fixed", bottom: 28, right: 28, background: bg, color: "#fff",
      padding: "14px 22px", borderRadius: 12, boxShadow: "0 8px 32px rgba(0,0,0,0.22)",
      fontWeight: 600, fontSize: 15, zIndex: 9999, maxWidth: 360, lineHeight: 1.5,
      animation: "slideUp .3s ease"
    }}>
      {msg}
    </div>
  );
}

function Spinner() {
  return (
    <div style={{ display: "flex", justifyContent: "center", padding: 48 }}>
      <div style={{
        width: 40, height: 40, border: "4px solid #e2e8f0",
        borderTop: "4px solid #0ea5e9", borderRadius: "50%",
        animation: "spin 0.8s linear infinite"
      }} />
    </div>
  );
}

function AuthPage({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handle = async (e) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      if (mode === "login") {
        const data = await apiFetch("/login", { method: "POST", body: JSON.stringify({ email: form.email, password: form.password }) });
        onLogin(data.token, data.user);
      } else {
        await apiFetch("/register", { method: "POST", body: JSON.stringify(form) });
        setMode("login");
        setError("Đăng ký thành công! Vui lòng đăng nhập.");
      }
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div style={{
      minHeight: "100vh", background: "linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #0f172a 100%)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 20
    }}>
      <div style={{
        background: "rgba(255,255,255,0.05)", backdropFilter: "blur(20px)",
        border: "1px solid rgba(255,255,255,0.12)", borderRadius: 24,
        padding: "48px 44px", width: "100%", maxWidth: 420,
        boxShadow: "0 24px 80px rgba(0,0,0,0.5)"
      }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{ fontSize: 42, marginBottom: 8 }}>✈️</div>
          <h1 style={{ color: "#fff", fontSize: 26, fontWeight: 800, margin: 0, letterSpacing: -0.5 }}>
            TravelBooking
          </h1>
          <p style={{ color: "#94a3b8", fontSize: 14, marginTop: 6 }}>
            Khám phá Việt Nam cùng chúng tôi
          </p>
        </div>

        {/* Tabs */}
        <div style={{
          display: "flex", background: "rgba(0,0,0,0.3)", borderRadius: 12,
          padding: 4, marginBottom: 28
        }}>
          {["login", "register"].map(m => (
            <button key={m} onClick={() => { setMode(m); setError(""); }}
              style={{
                flex: 1, padding: "10px 0", border: "none", borderRadius: 10, cursor: "pointer",
                fontWeight: 600, fontSize: 14, transition: "all .2s",
                background: mode === m ? "#0ea5e9" : "transparent",
                color: mode === m ? "#fff" : "#94a3b8"
              }}>
              {m === "login" ? "Đăng nhập" : "Đăng ký"}
            </button>
          ))}
        </div>

        {error && (
          <div style={{
            background: error.includes("thành công") ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)",
            border: `1px solid ${error.includes("thành công") ? "#22c55e44" : "#ef444444"}`,
            color: error.includes("thành công") ? "#86efac" : "#fca5a5",
            borderRadius: 10, padding: "12px 16px", marginBottom: 20, fontSize: 14
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handle}>
          {mode === "register" && (
            <div style={{ marginBottom: 16 }}>
              <label style={{ color: "#94a3b8", fontSize: 13, fontWeight: 600, display: "block", marginBottom: 6 }}>
                Họ và tên
              </label>
              <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                placeholder="Nguyễn Văn A" required
                style={{
                  width: "100%", padding: "12px 16px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.12)",
                  background: "rgba(255,255,255,0.06)", color: "#fff", fontSize: 15, outline: "none", boxSizing: "border-box"
                }} />
            </div>
          )}
          <div style={{ marginBottom: 16 }}>
            <label style={{ color: "#94a3b8", fontSize: 13, fontWeight: 600, display: "block", marginBottom: 6 }}>
              Email
            </label>
            <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com" required
              style={{
                width: "100%", padding: "12px 16px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.12)",
                background: "rgba(255,255,255,0.06)", color: "#fff", fontSize: 15, outline: "none", boxSizing: "border-box"
              }} />
          </div>
          <div style={{ marginBottom: 28 }}>
            <label style={{ color: "#94a3b8", fontSize: 13, fontWeight: 600, display: "block", marginBottom: 6 }}>
              Mật khẩu
            </label>
            <input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••" required
              style={{
                width: "100%", padding: "12px 16px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.12)",
                background: "rgba(255,255,255,0.06)", color: "#fff", fontSize: 15, outline: "none", boxSizing: "border-box"
              }} />
          </div>
          <button type="submit" disabled={loading}
            style={{
              width: "100%", padding: "14px", background: "linear-gradient(135deg, #0ea5e9, #6366f1)",
              color: "#fff", border: "none", borderRadius: 12, fontSize: 16, fontWeight: 700,
              cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1,
              transition: "opacity .2s"
            }}>
            {loading ? "Đang xử lý..." : mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
          </button>
        </form>

        <p style={{ color: "#475569", fontSize: 13, textAlign: "center", marginTop: 24, marginBottom: 0 }}>
          Demo: <span style={{ color: "#94a3b8" }}>demo@travel.com</span> /
          <span style={{ color: "#94a3b8" }}> 123456</span>
        </p>
      </div>
    </div>
  );
}

function TourCard({ tour, onBook }) {
  const [hovering, setHovering] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      style={{
        background: "#fff", borderRadius: 20, overflow: "hidden",
        boxShadow: hovering ? "0 20px 60px rgba(0,0,0,0.15)" : "0 4px 20px rgba(0,0,0,0.06)",
        transition: "all .3s ease", transform: hovering ? "translateY(-4px)" : "none"
      }}>
      <div style={{ position: "relative", height: 200, overflow: "hidden" }}>
        <img src={tour.imageUrl} alt={tour.name}
          style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform .4s ease",
            transform: hovering ? "scale(1.06)" : "scale(1)" }} />
        <div style={{
          position: "absolute", top: 14, right: 14,
          background: tour.availableSlots > 5 ? "#22c55e" : tour.availableSlots > 0 ? "#f59e0b" : "#ef4444",
          color: "#fff", borderRadius: 8, padding: "4px 10px", fontSize: 12, fontWeight: 700
        }}>
          {tour.availableSlots > 0 ? `Còn ${tour.availableSlots} chỗ` : "Hết chỗ"}
        </div>
      </div>
      <div style={{ padding: 22 }}>
        <h3 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 700, color: "#1e293b" }}>
          {tour.name}
        </h3>
        <p style={{ color: "#64748b", fontSize: 13, margin: "0 0 4px" }}>
          📍 {tour.destination}
        </p>
        <p style={{ color: "#64748b", fontSize: 13, margin: "0 0 14px" }}>
          ⏱️ {tour.duration}
        </p>
        <p style={{ color: "#475569", fontSize: 14, margin: "0 0 18px", lineHeight: 1.5 }}>
          {tour.description}
        </p>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <p style={{ color: "#94a3b8", fontSize: 11, margin: "0 0 2px", textTransform: "uppercase", letterSpacing: 0.5 }}>
              Giá từ
            </p>
            <p style={{ color: "#0ea5e9", fontSize: 20, fontWeight: 800, margin: 0 }}>
              {fmt(tour.price)}
            </p>
          </div>
          <button onClick={() => onBook(tour)} disabled={tour.availableSlots === 0}
            style={{
              background: tour.availableSlots > 0 ? "linear-gradient(135deg, #0ea5e9, #6366f1)" : "#e2e8f0",
              color: tour.availableSlots > 0 ? "#fff" : "#94a3b8",
              border: "none", borderRadius: 12, padding: "12px 22px", fontSize: 14,
              fontWeight: 700, cursor: tour.availableSlots > 0 ? "pointer" : "not-allowed", transition: "opacity .2s"
            }}>
            {tour.availableSlots > 0 ? "Đặt ngay" : "Hết chỗ"}
          </button>
        </div>
      </div>
    </div>
  );
}

function BookingModal({ tour, onConfirm, onClose, loading }) {
  if (!tour) return null;
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 1000,
      display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
      backdropFilter: "blur(4px)"
    }}>
      <div style={{
        background: "#fff", borderRadius: 24, padding: 36, width: "100%", maxWidth: 460,
        boxShadow: "0 32px 80px rgba(0,0,0,0.3)"
      }}>
        <h2 style={{ margin: "0 0 6px", fontSize: 22, fontWeight: 800, color: "#1e293b" }}>
          Xác nhận đặt tour
        </h2>
        <p style={{ color: "#64748b", fontSize: 14, margin: "0 0 28px" }}>
          Vui lòng kiểm tra thông tin trước khi thanh toán
        </p>

        <img src={tour.imageUrl} alt={tour.name}
          style={{ width: "100%", height: 180, objectFit: "cover", borderRadius: 14, marginBottom: 20 }} />

        <div style={{ background: "#f8fafc", borderRadius: 14, padding: 20, marginBottom: 24 }}>
          {[
            ["🏖️ Tour", tour.name],
            ["📍 Điểm đến", tour.destination],
            ["⏱️ Thời gian", tour.duration],
            ["🎫 Chỗ còn", `${tour.availableSlots} chỗ`],
          ].map(([label, value]) => (
            <div key={label} style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
              <span style={{ color: "#64748b", fontSize: 14 }}>{label}</span>
              <span style={{ color: "#1e293b", fontSize: 14, fontWeight: 600 }}>{value}</span>
            </div>
          ))}
          <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 12, marginTop: 4 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "#1e293b", fontWeight: 700, fontSize: 15 }}>Tổng tiền</span>
              <span style={{ color: "#0ea5e9", fontWeight: 800, fontSize: 22 }}>{fmt(tour.price)}</span>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={onClose} disabled={loading}
            style={{
              flex: 1, padding: "14px", background: "#f1f5f9", color: "#64748b",
              border: "none", borderRadius: 12, fontSize: 15, fontWeight: 600, cursor: "pointer"
            }}>
            Huỷ
          </button>
          <button onClick={onConfirm} disabled={loading}
            style={{
              flex: 2, padding: "14px", background: "linear-gradient(135deg, #0ea5e9, #6366f1)",
              color: "#fff", border: "none", borderRadius: 12, fontSize: 15,
              fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.8 : 1
            }}>
            {loading ? "⏳ Đang thanh toán..." : "💳 Thanh toán ngay"}
          </button>
        </div>
      </div>
    </div>
  );
}

function BookingResult({ result, onClose }) {
  if (!result) return null;
  const success = result.success;
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 1000,
      display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
      backdropFilter: "blur(4px)"
    }}>
      <div style={{
        background: "#fff", borderRadius: 24, padding: 40, width: "100%", maxWidth: 420,
        textAlign: "center", boxShadow: "0 32px 80px rgba(0,0,0,0.3)"
      }}>
        <div style={{ fontSize: 64, marginBottom: 16 }}>{success ? "🎉" : "😞"}</div>
        <h2 style={{ margin: "0 0 10px", fontSize: 22, fontWeight: 800,
          color: success ? "#16a34a" : "#dc2626" }}>
          {success ? "Đặt tour thành công!" : "Thanh toán thất bại"}
        </h2>
        <p style={{ color: "#64748b", fontSize: 15, margin: "0 0 28px", lineHeight: 1.6 }}>
          {result.message}
        </p>

        {success && result.payment && (
          <div style={{ background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 14, padding: 18, marginBottom: 24, textAlign: "left" }}>
            <p style={{ margin: "0 0 6px", color: "#166534", fontSize: 13, fontWeight: 700, textTransform: "uppercase" }}>
              Thông tin booking
            </p>
            {[
              ["Tour", result.tour?.name],
              ["Điểm đến", result.tour?.destination],
              ["Mã giao dịch", result.payment?.transactionId],
              ["Tổng tiền", fmt(result.payment?.amount)],
            ].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
                <span style={{ color: "#166534", fontSize: 13 }}>{k}</span>
                <span style={{ color: "#14532d", fontSize: 13, fontWeight: 600 }}>{v}</span>
              </div>
            ))}
          </div>
        )}

        <button onClick={onClose}
          style={{
            width: "100%", padding: "14px", borderRadius: 12, border: "none", fontSize: 15, fontWeight: 700,
            background: success ? "linear-gradient(135deg, #22c55e, #16a34a)" : "#f1f5f9",
            color: success ? "#fff" : "#64748b", cursor: "pointer"
          }}>
          {success ? "Về trang chính" : "Thử lại"}
        </button>
      </div>
    </div>
  );
}

function MyBookings({ token, onClose }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/my-bookings", {}, token)
      .then(setBookings)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  const statusColor = { confirmed: "#22c55e", pending: "#f59e0b", failed: "#ef4444", cancelled: "#6b7280" };
  const statusLabel = { confirmed: "✅ Đã xác nhận", pending: "⏳ Chờ xử lý", failed: "❌ Thất bại", cancelled: "🚫 Đã huỷ" };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 1000,
      display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
      backdropFilter: "blur(4px)"
    }}>
      <div style={{
        background: "#fff", borderRadius: 24, width: "100%", maxWidth: 540,
        maxHeight: "80vh", display: "flex", flexDirection: "column",
        boxShadow: "0 32px 80px rgba(0,0,0,0.3)"
      }}>
        <div style={{ padding: "28px 28px 16px", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#1e293b" }}>
            📋 Lịch sử đặt tour
          </h2>
          <button onClick={onClose}
            style={{ background: "#f1f5f9", border: "none", borderRadius: 8, padding: "8px 14px", cursor: "pointer", color: "#64748b", fontWeight: 600 }}>
            Đóng
          </button>
        </div>
        <div style={{ overflow: "auto", padding: 20 }}>
          {loading ? <Spinner /> : bookings.length === 0 ? (
            <div style={{ textAlign: "center", padding: 40, color: "#94a3b8" }}>
              <div style={{ fontSize: 40 }}>🗺️</div>
              <p>Bạn chưa đặt tour nào</p>
            </div>
          ) : bookings.map(b => (
            <div key={b._id} style={{
              background: "#f8fafc", borderRadius: 14, padding: 18, marginBottom: 14,
              border: "1px solid #e2e8f0"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontWeight: 700, color: "#1e293b", fontSize: 15 }}>{b.tourName}</span>
                <span style={{
                  background: statusColor[b.status] + "22", color: statusColor[b.status],
                  fontSize: 12, fontWeight: 700, padding: "3px 10px", borderRadius: 6
                }}>
                  {statusLabel[b.status]}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b", fontSize: 13 }}>
                  {new Date(b.createdAt).toLocaleDateString("vi-VN", { year: "numeric", month: "short", day: "numeric" })}
                </span>
                <span style={{ color: "#0ea5e9", fontWeight: 700, fontSize: 14 }}>{fmt(b.price)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("travel_token"));
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem("travel_user")); } catch { return null; } });
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedTour, setSelectedTour] = useState(null);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingResult, setBookingResult] = useState(null);
  const [showBookings, setShowBookings] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = "info") => setToast({ msg, type });

  const loadTours = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await apiFetch("/tours", {}, token);
      setTours(data);
    } catch {
      showToast("Không thể tải danh sách tour", "error");
    } finally { setLoading(false); }
  }, [token]);

  useEffect(() => { loadTours(); }, [loadTours]);

  const handleLogin = (t, u) => {
    setToken(t); setUser(u);
    localStorage.setItem("travel_token", t);
    localStorage.setItem("travel_user", JSON.stringify(u));
  };

  const handleLogout = () => {
    setToken(null); setUser(null);
    localStorage.removeItem("travel_token");
    localStorage.removeItem("travel_user");
  };

  const handleBook = async () => {
    setBookingLoading(true);
    try {
      const result = await apiFetch("/book-tour", {
        method: "POST",
        body: JSON.stringify({ tourId: selectedTour._id })
      }, token);
      setSelectedTour(null);
      setBookingResult(result);
      loadTours();
    } catch (err) {
      setSelectedTour(null);
      setBookingResult({ success: false, message: err.message });
    } finally { setBookingLoading(false); }
  };

  if (!token) return <AuthPage onLogin={handleLogin} />;

  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc" }}>
      {/* Global styles */}
      <style>{`
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
        body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
        input::placeholder { color: #475569; }
        input { caret-color: #0ea5e9; }
      `}</style>

      {/* Navbar */}
      <nav style={{
        background: "#0f172a", color: "#fff", padding: "0 28px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        height: 64, position: "sticky", top: 0, zIndex: 100,
        boxShadow: "0 2px 20px rgba(0,0,0,0.3)"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 24 }}>✈️</span>
          <span style={{ fontWeight: 800, fontSize: 18, letterSpacing: -0.5 }}>TravelBooking</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ color: "#94a3b8", fontSize: 14 }}>Xin chào, <b style={{ color: "#fff" }}>{user?.name}</b></span>
          <button onClick={() => setShowBookings(true)}
            style={{
              background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)",
              color: "#fff", borderRadius: 10, padding: "8px 16px", fontSize: 14,
              fontWeight: 600, cursor: "pointer"
            }}>
            📋 Đơn của tôi
          </button>
          <button onClick={handleLogout}
            style={{
              background: "transparent", border: "1px solid rgba(255,255,255,0.15)",
              color: "#94a3b8", borderRadius: 10, padding: "8px 14px", fontSize: 14,
              cursor: "pointer"
            }}>
            Đăng xuất
          </button>
        </div>
      </nav>

      {/* Hero */}
      <div style={{
        background: "linear-gradient(135deg, #0f172a 0%, #1e3a5f 60%, #164e63 100%)",
        padding: "64px 28px 56px", textAlign: "center"
      }}>
        <h1 style={{ color: "#fff", fontSize: 40, fontWeight: 900, margin: "0 0 14px", letterSpacing: -1 }}>
          Khám phá Việt Nam
        </h1>
        <p style={{ color: "#94a3b8", fontSize: 17, margin: 0, maxWidth: 500, marginInline: "auto" }}>
          Chọn tour yêu thích và bắt đầu hành trình tuyệt vời của bạn
        </p>
      </div>

      {/* Tours Grid */}
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "40px 24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#1e293b" }}>
            Tour nổi bật
          </h2>
          <span style={{ color: "#64748b", fontSize: 14 }}>{tours.length} tour có sẵn</span>
        </div>

        {loading ? <Spinner /> : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 24 }}>
            {tours.map(t => (
              <TourCard key={t._id} tour={t} onBook={setSelectedTour} />
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      <BookingModal
        tour={selectedTour}
        onConfirm={handleBook}
        onClose={() => setSelectedTour(null)}
        loading={bookingLoading}
      />
      <BookingResult
        result={bookingResult}
        onClose={() => { setBookingResult(null); }}
      />
      {showBookings && <MyBookings token={token} onClose={() => setShowBookings(false)} />}
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
