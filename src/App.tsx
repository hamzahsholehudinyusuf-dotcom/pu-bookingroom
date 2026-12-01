import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";

type Category = "Building A" | "Building B" | "Theater" | "Auditorium";
type Screen = "home" | "detail" | "form" | "bookings" | "notifications" | "profile";
type Room = {
  id: string;
  name: string;
  category: Category;
  floor: string;
  capacity: number;
  facilities: string[];
  maintenance?: boolean;
  presetBooked?: boolean;
};
type Booking = {
  id: number;
  roomId: string;
  name: string;
  purpose: string;
  date: string;
  start: string;
  end: string;
};

const Icon = ({ name, size = 20 }: { name: string; size?: number }) => {
  const paths: Record<string, ReactNode> = {
    home: <><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10M9 20v-6h6v6" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    back: <path d="m15 18-6-6 6-6" />,
    chevron: <path d="m9 18 6-6-6-6" />,
    building: <><path d="M4 21V4h11v17M15 9h5v12M8 8h3M8 12h3M8 16h3M2 21h20" /></>,
    people: <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2" /><path d="M3 20a6 6 0 0 1 12 0M14 15a5 5 0 0 1 7 5" /></>,
    wifi: <><path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0" /><circle cx="12" cy="19" r="1" fill="currentColor" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M14 3h6a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-6" /></>,
    help: <><circle cx="12" cy="12" r="9" /><path d="M9.8 9a2.3 2.3 0 1 1 3.3 2.1c-.8.4-1.1.9-1.1 1.9M12 17h.01" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7h.01" /></>,
    filter: <><path d="M4 7h16M7 12h10M10 17h4" /></>,
    empty: <><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 10V6a3 3 0 0 1 6 0v4" /></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
};

const categoryLabels: Record<Category, string> = {
  "Building A": "Gedung A",
  "Building B": "Gedung B",
  Theater: "Teater",
  Auditorium: "Auditorium",
};

const rooms: Room[] = [
  ...[1, 2, 3, 4].flatMap((floor) =>
    Array.from({ length: 12 }, (_, index) => {
      const number = floor * 100 + index;
      return {
        id: `B-${number}`,
        name: `B-${number}`,
        category: "Building B" as Category,
        floor: `Lantai ${floor}`,
        capacity: index % 3 === 0 ? 40 : index % 3 === 1 ? 32 : 24,
        facilities: ["Smart TV", "Wi-Fi", "Whiteboard", "AC"],
        presetBooked: ["B-103", "B-208", "B-304", "B-410"].includes(`B-${number}`),
        maintenance: ["B-111", "B-307"].includes(`B-${number}`),
      };
    }),
  ),
  ...Array.from({ length: 12 }, (_, index) => {
    const number = 410 + index;
    return {
      id: `A-${number}`,
      name: `A-${number}`,
      category: "Building A" as Category,
      floor: "Lantai 4",
      capacity: index < 4 ? 50 : 36,
      facilities: ["Projector", "Wi-Fi", "Whiteboard", "AC"],
      presetBooked: ["A-412", "A-418"].includes(`A-${number}`),
    };
  }),
  ...[1, 2, 3].map((number) => ({
    id: `Theater ${number}`,
    name: `Theater ${number}`,
    category: "Theater" as Category,
    floor: "Lantai Dasar",
    capacity: 120 + number * 20,
    facilities: ["Stage", "Sound System", "Projector", "AC"],
    presetBooked: number === 2,
  })),
  ...["Left", "Right"].map((side) => ({
    id: `Auditorium ${side}`,
    name: `Auditorium ${side}`,
    category: "Auditorium" as Category,
    floor: "Lantai Dasar",
    capacity: 250,
    facilities: ["Main Stage", "Sound System", "LED Screen", "AC"],
    presetBooked: side === "Right",
  })),
];

const timeSlots = Array.from({ length: 11 }, (_, index) => {
  const hour = index + 8;
  return `${String(hour).padStart(2, "0")}:00`;
});

const toLocalISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = toLocalISO(new Date());
const presetSlots = ["09:00", "10:00", "13:00", "14:00"];
const bookedSlotsFor = (room: Room, date: string, bookings: Booking[]) => {
  const set = new Set<string>(room.presetBooked && date === today ? presetSlots : []);
  bookings.filter((b) => b.roomId === room.id && b.date === date).forEach((b) => timeSlots.filter((t) => t >= b.start && t < b.end).forEach((t) => set.add(t)));
  return set;
};
const loadJSON = <T,>(key: string, fallback: T): T => { try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; } };
const greeting = () => { const h = new Date().getHours(); return h < 11 ? "Selamat pagi," : h < 15 ? "Selamat siang," : h < 18 ? "Selamat sore," : "Selamat malam,"; };

function UniversityLogo({ light = false, large = false }: { light?: boolean; large?: boolean }) {
  return (
    <div className={`brand ${light ? "brand-light" : ""} ${large ? "brand-large" : ""}`}>
      <div className={`brand-mark ${large ? "large" : ""}`}><span>PU</span></div>
      <div className="brand-copy">
        <strong>President University</strong>
        <span>{large ? "Room Booking System" : "Room Booking"}</span>
      </div>
    </div>
  );
}

function BottomNav({ active, navigate }: { active: Screen; navigate: (screen: Screen) => void }) {
  const items: { key: Screen; label: string; icon: string }[] = [
    { key: "home", label: "Home", icon: "home" },
    { key: "bookings", label: "Booking Saya", icon: "calendar" },
    { key: "notifications", label: "Notifikasi", icon: "bell" },
    { key: "profile", label: "Profil", icon: "user" },
  ];
  return (
    <nav className="bottom-nav" aria-label="Navigasi utama">
      {items.map((item) => (
        <button key={item.key} className={active === item.key || (active === "detail" && item.key === "home") ? "nav-item active" : "nav-item"} onClick={() => navigate(item.key)}>
          <Icon name={item.icon} size={21} />
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}

function AppHeader({ title, subtitle, back, onProfile, studentName }: { title?: string; subtitle?: string; back?: () => void; onProfile?: () => void; studentName?: string }) {
  if (title) {
    return (
      <header className="page-header">
        <button className="icon-button" onClick={back} aria-label="Kembali"><Icon name="back" /></button>
        <div className="page-title"><strong>{title}</strong>{subtitle && <span>{subtitle}</span>}</div>
        <div className="header-brand" aria-label="President University"><div className="mini-mark">PU</div><span>President<br />University</span></div>
      </header>
    );
  }
  return (
    <header className="home-header">
      <div className="home-identity">
        <UniversityLogo light />
        {studentName && <span>Halo, <strong>{studentName}</strong></span>}
      </div>
      {onProfile
        ? <button className="header-avatar" onClick={onProfile} aria-label="Buka profil"><Icon name="user" size={18} /></button>
        : <div className="header-avatar" aria-hidden="true"><Icon name="user" size={18} /></div>}
    </header>
  );
}

function StatusBadge({ status }: { status: "available" | "booked" | "maintenance" }) {
  const labels = { available: "Kosong", booked: "Terbooking", maintenance: "Maintenance" };
  return <span className={`status status-${status}`}><i />{labels[status]}</span>;
}

export default function App() {
  const [loggedIn, setLoggedIn] = useState(() => loadJSON<string>("pu-email", "") !== "");
  const [studentEmail, setStudentEmail] = useState(() => loadJSON<string>("pu-email", ""));
  const [screen, setScreen] = useState<Screen>("home");
  const [category, setCategory] = useState<Category>("Building B");
  const [query, setQuery] = useState("");
  const [selectedRoomId, setSelectedRoomId] = useState("B-100");
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>(() => loadJSON<Booking[]>("pu-bookings", []));
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [toast, setToast] = useState("");
  const [date, setDate] = useState(today);
  useEffect(() => { try { localStorage.setItem("pu-bookings", JSON.stringify(bookings)); } catch { /* storage unavailable */ } }, [bookings]);
  useEffect(() => { try { if (loggedIn) localStorage.setItem("pu-email", JSON.stringify(studentEmail)); else localStorage.removeItem("pu-email"); } catch { /* storage unavailable */ } }, [loggedIn, studentEmail]);

  const selectedRoom = rooms.find((room) => room.id === selectedRoomId) ?? rooms[0];

  const getStatus = (room: Room): "available" | "booked" | "maintenance" => {
    if (room.maintenance) return "maintenance";
    if (bookedSlotsFor(room, date, bookings).size > 0) return "booked";
    return "available";
  };

  const visibleRooms = useMemo(() => rooms.filter((room) =>
    room.category === category && room.name.toLowerCase().includes(query.toLowerCase())
  ), [category, query]);

  const roomGroups = useMemo(() => {
    return visibleRooms.reduce<Record<string, Room[]>>((groups, room) => {
      (groups[room.floor] ??= []).push(room);
      return groups;
    }, {});
  }, [visibleRooms]);

  const navigate = (next: Screen) => {
    setScreen(next);
    setToast("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openRoom = (room: Room) => {
    setSelectedRoomId(room.id);
    setSelectedSlot(null);
    navigate("detail");
  };

  const addBooking = (booking: Omit<Booking, "id">) => {
    setBookings((current) => [...current, { ...booking, id: Date.now() }]);
    setToast("Ruangan berhasil dipesan");
    setScreen("bookings");
  };

  const cancelBooking = () => {
    if (!cancelTarget) return;
    setBookings((current) => current.filter((booking) => booking.id !== cancelTarget.id));
    setCancelTarget(null);
    setToast("Booking dibatalkan. Ruangan kembali tersedia.");
  };

  const stats = useMemo(() => {
    const active = rooms.filter((room) => !room.maintenance);
    const used = active.reduce((n, room) => n + bookedSlotsFor(room, date, bookings).size, 0);
    return { total: rooms.length, free: active.filter((room) => bookedSlotsFor(room, date, bookings).size === 0).length, mine: bookings.length, usage: Math.round((used / (active.length * timeSlots.length)) * 100) };
  }, [date, bookings]);

  const studentName = studentEmail.split("@")[0] || "Mahasiswa";

  if (!loggedIn) return <LoginScreen onLogin={(email) => { setStudentEmail(email); setLoggedIn(true); }} />;

  return (
    <main className="app-shell">
      <div className="screen-transition" key={screen}>
        {screen === "home" && (
          <HomeScreen
            category={category}
            setCategory={setCategory}
            query={query}
            setQuery={setQuery}
            roomGroups={roomGroups}
            getStatus={getStatus}
            openRoom={openRoom}
            bookingCount={bookings.length}
            stats={stats}
            date={date}
            setDate={setDate}
            onBookings={() => navigate("bookings")}
            onProfile={() => navigate("profile")}
            studentName={studentName}
          />
        )}
        {screen === "detail" && (
          <DetailScreen
            room={selectedRoom}
            status={getStatus(selectedRoom)}
            selectedSlot={selectedSlot}
            setSelectedSlot={setSelectedSlot}
            bookings={bookings}
            date={date}
            back={() => navigate("home")}
            book={() => navigate("form")}
          />
        )}
        {screen === "form" && (
          <BookingForm room={selectedRoom} selectedSlot={selectedSlot} bookings={bookings} initialDate={date} defaultName={studentName} onCancel={() => navigate("detail")} onConfirm={addBooking} />
        )}
        {screen === "bookings" && (
          <BookingsScreen bookings={bookings} onCancel={setCancelTarget} onBrowse={() => navigate("home")} toast={toast} />
        )}
        {screen === "notifications" && <NotificationsScreen />}
        {screen === "profile" && <ProfileScreen studentEmail={studentEmail} studentName={studentName} onLogout={() => { setLoggedIn(false); setStudentEmail(""); setScreen("home"); }} />}
      </div>
      {screen !== "form" && <BottomNav active={screen} navigate={navigate} />}
      {cancelTarget && (
        <div className="modal-backdrop" role="presentation" onClick={() => setCancelTarget(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="cancel-title" onClick={(event) => event.stopPropagation()}>
            <div className="modal-icon"><Icon name="help" size={25} /></div>
            <strong id="cancel-title">Batalkan booking?</strong>
            <p>Yakin batalkan booking <b>{cancelTarget.roomId}</b> ini? Ruangan akan kembali tersedia.</p>
            <div className="modal-actions">
              <button className="button button-secondary" onClick={() => setCancelTarget(null)}>Tidak</button>
              <button className="button button-danger" onClick={cancelBooking}>Ya, Batalkan</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function LoginScreen({ onLogin }: { onLogin: (email: string) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail.endsWith("@student.president.ac.id")) {
      setError("Gunakan email mahasiswa Presiden University");
      return;
    }
    if (password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }
    setError("");
    onLogin(normalizedEmail);
  };
  return (
    <main className="login-screen">
      <div className="login-brand"><UniversityLogo light large /></div>
      <section className="login-panel">
        <span className="eyebrow">Student Access</span>
        <h1>Presiden University<br />Room Booking</h1>
        <p>Masuk untuk melihat ketersediaan dan memesan ruangan kampus secara real-time.</p>
        <form className="login-form" onSubmit={submit}>
          <label>Email Mahasiswa
            <input type="email" autoComplete="email" value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} placeholder="nama@student.president.ac.id" />
          </label>
          <label>Password
            <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Masukkan password" />
          </label>
          {error && <div className="form-error"><Icon name="info" size={17} />{error}</div>}
          <button className="forgot-link" type="button" onClick={() => setError("Silakan hubungi Student Affairs untuk mengatur ulang password.")}>Lupa Password?</button>
          <button className="button button-primary button-large" type="submit" disabled={!email.trim() || !password}>Masuk <Icon name="chevron" /></button>
        </form>
        <small>Login menggunakan akun mahasiswa Presiden University</small>
      </section>
    </main>
  );
}

function HomeScreen({
  category, setCategory, query, setQuery, roomGroups, getStatus, openRoom, bookingCount, onBookings, onProfile, studentName, stats, date, setDate,
}: {
  category: Category; setCategory: (category: Category) => void; query: string; setQuery: (query: string) => void;
  roomGroups: Record<string, Room[]>; getStatus: (room: Room) => "available" | "booked" | "maintenance";
  openRoom: (room: Room) => void; bookingCount: number; onBookings: () => void; onProfile: () => void; studentName: string;
  stats: { total: number; free: number; mine: number; usage: number }; date: string; setDate: (date: string) => void;
}) {
  const categories: Category[] = ["Building B", "Building A", "Theater", "Auditorium"];
  return (
    <>
      <AppHeader onProfile={onProfile} studentName={studentName} />
      <section className="home-intro">
        <span>{greeting()}</span>
        <h1>Temukan ruang idealmu.</h1>
        <div className="search-box"><Icon name="search" /><input aria-label="Cari ruangan" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nomor atau nama ruangan" />{query && <button onClick={() => setQuery("")} aria-label="Hapus pencarian"><Icon name="close" size={17} /></button>}</div>
        {bookingCount > 0 && <button className="active-summary" onClick={onBookings}><div><Icon name="calendar" /></div><p><strong>{bookingCount} booking aktif</strong><span>Semua jadwalmu tersimpan dan sinkron.</span></p><Icon name="chevron" size={18} /></button>}
      </section>
      <section className="stats" aria-label="Ringkasan ketersediaan">
        <div><span>Total ruangan</span><strong>{stats.total}</strong></div>
        <div><span>Kosong sepanjang hari</span><strong>{stats.free}</strong></div>
        <div><span>Tingkat penggunaan</span><strong>{stats.usage}%</strong></div>
        <div><span>Booking saya</span><strong>{stats.mine}</strong></div>
        <label className="date-picker">Tanggal<input type="date" min={today} value={date} onChange={(event) => event.target.value && setDate(event.target.value)} /></label>
      </section>
      <section className="content-section">
        <div className="section-heading"><div><span>Lokasi</span><h2>Pilih ruangan</h2></div><div className="live-indicator"><i /> Live</div></div>
        <div className="tabs" role="tablist">
          {categories.map((item) => <button role="tab" aria-selected={category === item} className={category === item ? "tab active" : "tab"} key={item} onClick={() => { setCategory(item); setQuery(""); }}>{categoryLabels[item]}</button>)}
        </div>
        {Object.entries(roomGroups).length ? Object.entries(roomGroups).map(([floor, floorRooms]) => (
          <div className="floor-group" key={floor}>
            <div className="floor-title"><strong>{floor}</strong><span>{floorRooms.length} ruangan</span></div>
            <div className="room-grid">
              {floorRooms.map((room) => {
                const status = getStatus(room);
                return (
                  <button className="room-card" onClick={() => openRoom(room)} key={room.id}>
                    <div className={`room-icon room-icon-${status}`}><Icon name="building" size={19} /></div>
                    <div className="room-info"><strong>{room.name}</strong><span><Icon name="people" size={14} /> {room.capacity} orang</span></div>
                    <StatusBadge status={status} />
                  </button>
                );
              })}
            </div>
          </div>
        )) : <div className="empty-state"><div><Icon name="search" size={26} /></div><strong>Ruangan tidak ditemukan</strong><p>Coba gunakan nomor atau nama ruangan lain.</p></div>}
      </section>
    </>
  );
}

function DetailScreen({ room, status, selectedSlot, setSelectedSlot, bookings, date, back, book }: {
  room: Room; status: "available" | "booked" | "maintenance"; selectedSlot: string | null;
  setSelectedSlot: (slot: string) => void; bookings: Booking[]; date: string; back: () => void; book: () => void;
}) {
  const bookedSlots = bookedSlotsFor(room, date, bookings);
  const availableSlots = room.maintenance ? [] : timeSlots.filter((slot) => !bookedSlots.has(slot));
  const selectedSlotIsAvailable = selectedSlot !== null && availableSlots.includes(selectedSlot);
  return (
    <>
      <AppHeader title="Detail Ruangan" subtitle={room.name} back={back} />
      <section className="room-hero">
        <div className="hero-pattern"><Icon name="building" size={58} /></div>
        <div className="hero-content"><div><span>{categoryLabels[room.category]} · {room.floor}</span><h1>{room.name}</h1></div><StatusBadge status={status} /></div>
      </section>
      <section className="detail-content">
        <div className="capacity-row">
          <div className="info-chip"><Icon name="people" /><p><span>Kapasitas</span><strong>{room.capacity} orang</strong></p></div>
          <div className="info-chip"><Icon name="clock" /><p><span>Jam buka</span><strong>08.00–19.00</strong></p></div>
        </div>
        <div className="detail-section"><div className="section-heading compact"><div><span>Fasilitas</span><h2>Yang tersedia</h2></div></div><div className="facility-list">{room.facilities.map((facility) => <span key={facility}><Icon name={facility === "Wi-Fi" ? "wifi" : "check"} size={15} />{facility}</span>)}</div></div>
        <div className="detail-section">
          <div className="section-heading compact"><div><span>{new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}</span><h2>Pilih waktu tersedia</h2></div><div className="legend"><i className="available-dot" />Real-time</div></div>
          <div className="slot-grid">
            {availableSlots.map((slot) => {
              const end = `${String(Number(slot.slice(0, 2)) + 1).padStart(2, "0")}:00`;
              return <button id={`slot-${room.id}-${slot.replace(":", "")}`} key={`${room.id}-${date}-${slot}`} aria-pressed={selectedSlot === slot} className={`slot ${selectedSlot === slot ? "selected" : ""}`} onClick={() => setSelectedSlot(slot)}><span>{slot}</span><small>– {end}</small></button>;
            })}
          </div>
          {availableSlots.length
            ? <p className="slot-help"><Icon name="info" size={16} /> Hanya waktu yang masih tersedia yang ditampilkan.</p>
            : <div className="no-slots"><Icon name="calendar" /><div><strong>Tidak ada slot tersedia</strong><span>Coba pilih ruangan lain.</span></div></div>}
        </div>
      </section>
      <div className="sticky-action">
        <div><span>Waktu dipilih</span><strong>{selectedSlotIsAvailable ? `${selectedSlot}–${String(Number(selectedSlot.slice(0, 2)) + 1).padStart(2, "0")}:00` : "Belum dipilih"}</strong></div>
        <button className="button button-primary" disabled={!selectedSlotIsAvailable} onClick={book}>Book Now</button>
      </div>
    </>
  );
}

function BookingForm({ room, selectedSlot, bookings, initialDate, defaultName, onCancel, onConfirm }: {
  room: Room; selectedSlot: string | null; bookings: Booking[]; initialDate: string; defaultName: string; onCancel: () => void; onConfirm: (booking: Omit<Booking, "id">) => void;
}) {
  const startHour = selectedSlot ? Number(selectedSlot.slice(0, 2)) : 8;
  const [name, setName] = useState(defaultName);
  const [purpose, setPurpose] = useState("");
  const [date, setDate] = useState(initialDate);
  const [start, setStart] = useState(selectedSlot ?? "08:00");
  const [end, setEnd] = useState(`${String(startHour + 1).padStart(2, "0")}:00`);
  const [error, setError] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !purpose.trim() || !date || start >= end) {
      setError(start >= end ? "Jam selesai harus setelah jam mulai." : "Lengkapi semua informasi booking.");
      return;
    }
    const taken = bookedSlotsFor(room, date, bookings);
    if (room.maintenance || timeSlots.filter((t) => t >= start && t < end).some((t) => taken.has(t))) {
      setError("Jam yang dipilih bentrok dengan booking lain. Pilih jam yang masih kosong.");
      return;
    }
    onConfirm({ roomId: room.id, name, purpose, date, start, end });
  };
  return (
    <>
      <AppHeader title="Form Booking" subtitle={room.name} back={onCancel} />
      <form className="booking-form" onSubmit={submit}>
        <div className="booking-room-summary"><div className="room-icon room-icon-available"><Icon name="building" /></div><div><span>{categoryLabels[room.category]} · {room.floor}</span><strong>{room.name}</strong></div><StatusBadge status="available" /></div>
        <div className="form-section"><div className="form-section-title"><span>01</span><div><strong>Informasi pemesan</strong><p>Data penanggung jawab ruangan</p></div></div>
          <label>Nama pemesan<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Masukkan nama lengkap" /></label>
          <label>Keperluan<textarea value={purpose} onChange={(event) => setPurpose(event.target.value)} placeholder="Contoh: Diskusi kelompok mata kuliah..." rows={3} /></label>
        </div>
        <div className="form-section"><div className="form-section-title"><span>02</span><div><strong>Jadwal booking</strong><p>Tentukan tanggal dan durasi</p></div></div>
          <label>Tanggal<input type="date" min={today} value={date} onChange={(event) => setDate(event.target.value)} /></label>
          <div className="form-row">
            <label>Jam mulai<select value={start} onChange={(event) => setStart(event.target.value)}>{timeSlots.map((time) => <option key={time}>{time}</option>)}</select></label>
            <label>Jam selesai<select value={end} onChange={(event) => setEnd(event.target.value)}>{[...timeSlots.slice(1), "20:00"].map((time) => <option key={time}>{time}</option>)}</select></label>
          </div>
        </div>
        {error && <div className="form-error"><Icon name="info" size={17} />{error}</div>}
        <div className="form-actions"><button type="button" className="button button-secondary" onClick={onCancel}>Batal</button><button className="button button-primary" type="submit">Confirm Booking <Icon name="check" /></button></div>
      </form>
    </>
  );
}

function BookingsScreen({ bookings, onCancel, onBrowse, toast }: { bookings: Booking[]; onCancel: (booking: Booking) => void; onBrowse: () => void; toast: string }) {
  return (
    <>
      <AppHeader />
      <section className="standard-page">
        <div className="page-intro"><span>Jadwal saya</span><h1>My Bookings</h1><p>Kelola semua pemesanan ruangan aktifmu.</p></div>
        {toast && <div className="toast"><Icon name="check" size={18} />{toast}</div>}
        {bookings.length ? <div className="booking-list">{bookings.map((booking) => (
          <article className="booking-card" key={booking.id}>
            <div className="booking-date"><strong>{new Date(`${booking.date}T00:00:00`).getDate()}</strong><span>{new Date(`${booking.date}T00:00:00`).toLocaleDateString("id-ID", { month: "short" })}</span></div>
            <div className="booking-main"><div><StatusBadge status="booked" /><span className="booking-code">#{String(booking.id).slice(-5)}</span></div><h2>{booking.roomId}</h2><p>{booking.purpose}</p><div className="booking-meta"><span><Icon name="clock" size={15} />{booking.start}–{booking.end}</span><span><Icon name="building" size={15} />{rooms.find((room) => room.id === booking.roomId)?.floor}</span></div><button className="cancel-link" onClick={() => onCancel(booking)}>Cancel Booking</button></div>
          </article>
        ))}</div> : <div className="empty-state spacious"><div><Icon name="empty" size={30} /></div><strong>Belum ada booking</strong><p>Ruangan yang kamu pesan akan muncul di sini.</p><button className="button button-primary" onClick={onBrowse}>Cari Ruangan</button></div>}
      </section>
    </>
  );
}

function NotificationsScreen() {
  return (
    <>
      <AppHeader />
      <section className="standard-page"><div className="page-intro"><span>Pusat informasi</span><h1>Notifikasi</h1><p>Update terbaru seputar booking ruanganmu.</p></div>
        <div className="notification-card unread"><div><Icon name="bell" /></div><p><strong>Sistem booking siap digunakan</strong><span>Status ruangan diperbarui secara real-time. Kamu tidak perlu refresh halaman.</span><small>Baru saja</small></p></div>
        <div className="notification-card"><div><Icon name="info" /></div><p><strong>Pengingat penggunaan ruangan</strong><span>Pastikan ruangan ditinggalkan dalam keadaan rapi setelah digunakan.</span><small>Hari ini</small></p></div>
      </section>
    </>
  );
}

function ProfileScreen({ onLogout, studentEmail, studentName }: { onLogout: () => void; studentEmail: string; studentName: string }) {
  const [panel, setPanel] = useState<"account" | "help" | "about" | null>(null);
  return (
    <>
      <AppHeader />
      <section className="standard-page"><div className="page-intro"><span>Akun</span><h1>Profil</h1></div>
        <div className="profile-card"><div className="profile-avatar">{studentName.slice(0, 2).toUpperCase()}</div><div><strong>{studentName}</strong><span>President University Student</span><small>{studentEmail}</small></div></div>
        <div className="menu-list">
          <button onClick={() => setPanel(panel === "account" ? null : "account")}><span><Icon name="user" />Informasi akun</span><Icon name="chevron" /></button>
          <button onClick={() => setPanel(panel === "help" ? null : "help")}><span><Icon name="help" />Bantuan & FAQ</span><Icon name="chevron" /></button>
          <button onClick={() => setPanel(panel === "about" ? null : "about")}><span><Icon name="info" />Tentang aplikasi</span><Icon name="chevron" /></button>
          <button className="logout" onClick={onLogout}><span><Icon name="logout" />Keluar</span><Icon name="chevron" /></button>
        </div>
        {panel && <div className="profile-panel">
          <strong>{panel === "account" ? "Informasi akun" : panel === "help" ? "Bantuan & FAQ" : "Tentang aplikasi"}</strong>
          <p>{panel === "account" ? "Akun terverifikasi sebagai mahasiswa aktif President University." : panel === "help" ? "Butuh bantuan? Hubungi Student Affairs melalui helpdesk kampus." : "Aplikasi booking ruangan real-time resmi untuk komunitas President University."}</p>
        </div>}
        <p className="version">President University Room Booking · v1.0</p>
      </section>
    </>
  );
}
