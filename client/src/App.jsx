import { Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "./api";

const today = () => new Date().toLocaleDateString("en-CA");
const slots = ["Morning (fasting)", "After breakfast", "After lunch", "After dinner"];

function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("sweety_user");
    return saved ? JSON.parse(saved) : null;
  });

  function loginSession(data) {
    localStorage.setItem("sweety_token", data.token);
    localStorage.setItem("sweety_user", JSON.stringify(data.user));
    setUser(data.user);
  }

  function logout() {
    localStorage.removeItem("sweety_token");
    localStorage.removeItem("sweety_user");
    setUser(null);
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/register" element={<AuthPage mode="register" onSuccess={loginSession} />} />
        <Route path="*" element={<AuthPage mode="login" onSuccess={loginSession} />} />
      </Routes>
    );
  }

  return (
    <div className="app-shell">
      <Navbar user={user} logout={logout} />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/history" element={<History />} />
          <Route path="/reading/new" element={<ReadingForm />} />
          <Route path="/reading/:id/edit" element={<ReadingForm />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  );
}

function Navbar({ user, logout }) {
  const navigate = useNavigate();
  return (
    <header className="navbar">
      <button className="brand" onClick={() => navigate("/")}><span>♥</span> Sweety</button>
      <nav>
        <button onClick={() => navigate("/")}>Dashboard</button>
        <button onClick={() => navigate("/history")}>History</button>
        <button onClick={() => navigate("/reports")}>Reports</button>
      </nav>
      <div className="user-menu">
        <span>{user.name}</span>
        <button className="logout" onClick={logout}>Log out</button>
      </div>
    </header>
  );
}

function AuthPage({ mode, onSuccess }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await api.post(`/auth/${mode}`, form);
      onSuccess(response.data);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to continue. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand"><span>♥</span><h1>Sweety</h1></div>
        <p className="subtitle">Blood glucose tracker</p>
        <h2>{mode === "register" ? "Create your account" : "Welcome back"}</h2>
        {error && <div className="alert error">{error}</div>}
        <form onSubmit={submit}>
          {mode === "register" && (
            <label>Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          )}
          <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
          <label>Password<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
          <button className="primary" disabled={loading}>{loading ? "Please wait..." : mode === "register" ? "Create account" : "Log in"}</button>
        </form>
        <button className="link" onClick={() => navigate(mode === "register" ? "/login" : "/register")}>
          {mode === "register" ? "Already have an account? Log in" : "New here? Create an account"}
        </button>
      </div>
    </div>
  );
}

function Dashboard() {
  const navigate = useNavigate();
  const [readings, setReadings] = useState([]);
  useEffect(() => {
    api.get("/readings").then((r) => setReadings(r.data)).catch(() => setReadings([]));
  }, []);
  const todayReadings = readings.filter((r) => r.reading_date === today());
  const stats = todayReadings.length
    ? {
        average: (todayReadings.reduce((sum, r) => sum + Number(r.glucose_value), 0) / todayReadings.length).toFixed(1),
        highest: Math.max(...todayReadings.map((r) => r.glucose_value)),
        lowest: Math.min(...todayReadings.map((r) => r.glucose_value)),
      }
    : null;

  return (
    <>
      <div className="page-heading">
        <div><p className="eyebrow">Today</p><h1>Good day, stay healthy</h1></div>
        <button className="primary" onClick={() => navigate("/reading/new")}>+ Add reading</button>
      </div>
      <div className="metric-grid">
        <Metric label="Today's readings" value={`${todayReadings.length} / 4`} />
        <Metric label="Average" value={stats ? `${stats.average} mg/dl` : "—"} />
        <Metric label="Highest" value={stats ? `${stats.highest} mg/dl` : "—"} />
        <Metric label="Lowest" value={stats ? `${stats.lowest} mg/dl` : "—"} />
      </div>
      <section className="panel">
        <div className="panel-heading"><h2>Latest readings</h2><button className="link" onClick={() => navigate("/history")}>View history</button></div>
        {readings.length ? <ReadingTable readings={readings.slice(0, 5)} /> : <EmptyState text="No readings yet. Add your first glucose reading." />}
      </section>
    </>
  );
}

function Metric({ label, value }) {
  return <div className="metric"><p>{label}</p><strong>{value}</strong></div>;
}

function ReadingTable({ readings, onEdit, onDelete }) {
  const navigate = useNavigate();
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Date</th><th>Time slot</th><th>Glucose</th>{onEdit && <th>Actions</th>}</tr></thead>
        <tbody>
          {readings.map((r) => (
            <tr key={r.id}>
              <td>{r.reading_date}</td>
              <td>{r.time_slot}</td>
              <td><strong>{r.glucose_value}</strong> mg/dl</td>
              {onEdit && (
                <td className="actions">
                  <button className="text-button" onClick={() => navigate(`/reading/${r.id}/edit`)}>Edit</button>
                  <button className="text-button danger" onClick={() => onDelete(r)}>Delete</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function History() {
  const navigate = useNavigate();
  const [readings, setReadings] = useState([]);
  const [error, setError] = useState("");

  async function load() {
    try {
      setReadings((await api.get("/readings")).data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load readings.");
    }
  }
  useEffect(() => { load(); }, []);

  async function remove(reading) {
    if (!window.confirm("Delete this reading?")) return;
    await api.delete(`/readings/${reading.id}`);
    load();
  }

  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">Your records</p><h1>Reading history</h1></div><button className="primary" onClick={() => navigate("/reading/new")}>+ Add reading</button></div>
      {error && <div className="alert error">{error}</div>}
      <section className="panel">
        {readings.length ? <ReadingTable readings={readings} onEdit onDelete={remove} /> : <EmptyState text="No readings in your history." />}
      </section>
    </>
  );
}

function ReadingForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [form, setForm] = useState({ reading_date: today(), time_slot: "Morning (fasting)", glucose_value: "" });
  const [error, setError] = useState("");

  useEffect(() => {
    if (id) api.get(`/readings/${id}`).then((r) => setForm({
      reading_date: r.data.reading_date,
      time_slot: r.data.time_slot,
      glucose_value: r.data.glucose_value,
    })).catch((err) => setError(err.response?.data?.message || "Unable to load reading."));
  }, [id]);

  function validate() {
    if (form.glucose_value === "") return "Please enter a glucose value.";
    if (!Number.isInteger(Number(form.glucose_value)) || Number(form.glucose_value) < 40 || Number(form.glucose_value) > 600) {
      return "Value must be between 40 and 600 mg/dl.";
    }
    if (form.reading_date > today()) return "Date cannot be in the future.";
    return "";
  }

  async function submit(event) {
    event.preventDefault();
    const message = validate();
    if (message) return setError(message);
    try {
      if (id) await api.put(`/readings/${id}`, form);
      else await api.post("/readings", form);
      navigate("/history");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save reading.");
    }
  }

  return (
    <div className="form-layout">
      <section className="panel form-panel">
        <div className="panel-heading"><h1>{id ? "Edit reading" : "Add reading"}</h1></div>
        {error && <div className="alert error">{error}</div>}
        <form onSubmit={submit}>
          <label>Date<input type="date" max={today()} value={form.reading_date} onChange={(e) => setForm({ ...form, reading_date: e.target.value })} /></label>
          <label>Time slot<select value={form.time_slot} onChange={(e) => setForm({ ...form, time_slot: e.target.value })}>{slots.map((slot) => <option key={slot}>{slot}</option>)}</select></label>
          <label>Glucose value (mg/dl)<input type="number" min="40" max="600" step="1" value={form.glucose_value} onChange={(e) => setForm({ ...form, glucose_value: e.target.value })} /></label>
          <div className="form-actions"><button type="button" className="secondary" onClick={() => navigate(-1)}>Cancel</button><button className="primary">{id ? "Save changes" : "Add reading"}</button></div>
        </form>
      </section>
    </div>
  );
}

function Reports() {
  const [type, setType] = useState("daily");
  const [date, setDate] = useState(today());
  const [month, setMonth] = useState(today().slice(0, 7));
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    setError("");
    setData(null);
    try {
      let path;
      if (type === "daily") path = `/reports/daily?date=${date}`;
      if (type === "month-to-date") path = `/reports/month-to-date?month=${month}&date=${date}`;
      if (type === "monthly") path = "/reports/monthly";
      setData((await api.get(path)).data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load report.");
    }
  }

  useEffect(() => { load(); }, [type]);

  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">Insights</p><h1>Reports</h1></div></div>
      <section className="panel">
        <div className="report-controls">
          <label>Report type<select value={type} onChange={(e) => setType(e.target.value)}><option value="daily">Daily report</option><option value="month-to-date">Month-to-date</option><option value="monthly">Monthly</option></select></label>
          {(type === "daily" || type === "month-to-date") && <label>Select date<input type="date" max={today()} value={date} onChange={(e) => setDate(e.target.value)} /></label>}
          {type === "month-to-date" && <label>Select month<input type="month" max={today().slice(0, 7)} value={month} onChange={(e) => setMonth(e.target.value)} /></label>}
          <button className="primary" onClick={load}>Generate</button>
        </div>
      </section>
      {error && <div className="alert error">{error}</div>}
      {data && (
        <>
          {data.total === 0 ? <section className="panel"><EmptyState text="No readings found for this report period." /></section> : (
            <>
              <div className="metric-grid">
                <Metric label="Readings" value={data.total} />
                <Metric label="Highest" value={`${data.highest} mg/dl`} />
                <Metric label="Lowest" value={`${data.lowest} mg/dl`} />
                <Metric label="Average" value={`${data.average} mg/dl`} />
              </div>
              {type === "daily" && <section className="panel"><ReadingTable readings={data.readings} /></section>}
            </>
          )}
        </>
      )}
    </>
  );
}

function EmptyState({ text }) {
  return <div className="empty-state"><div>♥</div><p>{text}</p></div>;
}

export default App;
