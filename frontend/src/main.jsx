import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BarChart3,
  Building2,
  LogOut,
  Plus,
  Search,
  Shield,
  Star,
  Store,
  User,
  Users
} from "lucide-react";
import "./styles.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";
const roles = { ADMIN: "System Administrator", USER: "Normal User", OWNER: "Store Owner" };

function api(path, { token, method = "GET", body } = {}) {
  return fetch(`${API_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  }).then(async (response) => {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw data;
    return data;
  });
}

function App() {
  const [session, setSession] = useState(() => {
    const saved = localStorage.getItem("store-rating-session");
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    if (session) localStorage.setItem("store-rating-session", JSON.stringify(session));
    else localStorage.removeItem("store-rating-session");
  }, [session]);

  if (!session) return <AuthScreen onSession={setSession} />;

  return (
    <Shell session={session} onLogout={() => setSession(null)}>
      {session.user.role === "ADMIN" && <AdminDashboard session={session} />}
      {session.user.role === "USER" && <UserDashboard session={session} />}
      {session.user.role === "OWNER" && <OwnerDashboard session={session} />}
    </Shell>
  );
}

function AuthScreen({ onSession }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", address: "", password: "" });
  const [message, setMessage] = useState("");

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    try {
      const path = mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const data = await api(path, { method: "POST", body: form });
      onSession(data);
    } catch (error) {
      setMessage(error.message || formatErrors(error.errors));
    }
  }

  return (
    <main className="authPage">
      <section className="authPanel">
        <div>
          <div className="brandMark"><Store size={30} /></div>
          <h1>Store Rating Platform</h1>
          <p>Sign in once and continue with the workspace built for your role.</p>
        </div>
        <form onSubmit={submit} className="form">
          <div className="segmented">
            <button type="button" className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>Login</button>
            <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => setMode("signup")}>Sign up</button>
          </div>
          {mode === "signup" && (
            <>
              <Field label="Name" value={form.name} onChange={(name) => setForm({ ...form, name })} />
              <Field label="Address" value={form.address} onChange={(address) => setForm({ ...form, address })} />
            </>
          )}
          <Field label="Email" type="email" value={form.email} onChange={(email) => setForm({ ...form, email })} />
          <Field label="Password" type="password" value={form.password} onChange={(password) => setForm({ ...form, password })} />
          {message && <p className="error">{message}</p>}
          <button className="primary" type="submit">{mode === "login" ? "Login" : "Create account"}</button>
        </form>
      </section>
    </main>
  );
}

function Shell({ session, onLogout, children }) {
  return (
    <div className="appShell">
      <aside className="sidebar">
        <div className="logo"><Store /> StoreRate</div>
        <nav>
          <span><User size={18} />{session.user.name}</span>
          <span><Shield size={18} />{roles[session.user.role]}</span>
        </nav>
        <button className="ghost" onClick={onLogout}><LogOut size={18} />Logout</button>
      </aside>
      <main className="workspace">{children}</main>
    </div>
  );
}

function AdminDashboard({ session }) {
  const [metrics, setMetrics] = useState(null);
  const [users, setUsers] = useState([]);
  const [stores, setStores] = useState([]);
  const [userFilters, setUserFilters] = useState({});
  const [storeFilters, setStoreFilters] = useState({});
  const [userSort, setUserSort] = useState({ sortBy: "name", sortDir: "asc" });
  const [storeSort, setStoreSort] = useState({ sortBy: "name", sortDir: "asc" });

  async function load() {
    const [dash, userData, storeData] = await Promise.all([
      api("/api/admin/dashboard", { token: session.token }),
      api(`/api/admin/users?${qs({ ...userFilters, ...userSort })}`, { token: session.token }),
      api(`/api/admin/stores?${qs({ ...storeFilters, ...storeSort })}`, { token: session.token })
    ]);
    setMetrics(dash);
    setUsers(userData.users);
    setStores(storeData.stores);
  }

  useEffect(() => { load().catch(console.error); }, [JSON.stringify(userFilters), JSON.stringify(storeFilters), JSON.stringify(userSort), JSON.stringify(storeSort)]);

  return (
    <>
      <Header title="Administrator Dashboard" subtitle="Create records, inspect users, and monitor platform totals." />
      <div className="metrics">
        <Metric icon={<Users />} label="Users" value={metrics?.totalUsers ?? "-"} />
        <Metric icon={<Building2 />} label="Stores" value={metrics?.totalStores ?? "-"} />
        <Metric icon={<Star />} label="Ratings" value={metrics?.totalRatings ?? "-"} />
      </div>
      <section className="gridTwo">
        <CreateUser token={session.token} onCreated={load} />
        <CreateStore token={session.token} onCreated={load} />
      </section>
      <DataPanel title="Users" filters={["name", "email", "address", "role"]} values={userFilters} onFilter={setUserFilters}>
        <Table columns={["name", "email", "address", "role", "rating"]} rows={users} sort={userSort} setSort={setUserSort} />
      </DataPanel>
      <DataPanel title="Stores" filters={["name", "email", "address"]} values={storeFilters} onFilter={setStoreFilters}>
        <Table columns={["name", "email", "address", "rating"]} rows={stores} sort={storeSort} setSort={setStoreSort} />
      </DataPanel>
    </>
  );
}

function UserDashboard({ session }) {
  const [stores, setStores] = useState([]);
  const [filters, setFilters] = useState({});
  const [sort, setSort] = useState({ sortBy: "name", sortDir: "asc" });
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    const data = await api(`/api/stores?${qs({ ...filters, ...sort })}`, { token: session.token });
    setStores(data.stores);
  }

  useEffect(() => { load().catch(console.error); }, [JSON.stringify(filters), JSON.stringify(sort)]);

  async function rate(storeId, score) {
    await api(`/api/stores/${storeId}/rating`, { token: session.token, method: "PUT", body: { score } });
    load();
  }

  async function updatePassword(event) {
    event.preventDefault();
    setNotice("");
    try {
      await api("/api/auth/password", { token: session.token, method: "PUT", body: { password } });
      setPassword("");
      setNotice("Password updated.");
    } catch (error) {
      setNotice(error.message || formatErrors(error.errors));
    }
  }

  return (
    <>
      <Header title="Stores" subtitle="Search stores and rate your recent experiences." />
      <PasswordPanel password={password} setPassword={setPassword} notice={notice} onSubmit={updatePassword} />
      <DataPanel title="Registered Stores" filters={["name", "address"]} values={filters} onFilter={setFilters}>
        <table>
          <thead>
            <tr>
              {["name", "address", "rating", "user_rating"].map((column) => (
                <SortableTh key={column} column={column} sort={sort} setSort={setSort} />
              ))}
              <th>Submit Rating</th>
            </tr>
          </thead>
          <tbody>
            {stores.map((store) => (
              <tr key={store.id}>
                <td>{store.name}</td>
                <td>{store.address}</td>
                <td>{store.rating || "No ratings"}</td>
                <td>{store.user_rating || "Not rated"}</td>
                <td><RatingPicker value={store.user_rating} onChange={(score) => rate(store.id, score)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataPanel>
    </>
  );
}

function OwnerDashboard({ session }) {
  const [data, setData] = useState({ stores: [], ratings: [] });
  const [sort, setSort] = useState({ sortBy: "name", sortDir: "asc" });
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setData(await api(`/api/owner/dashboard?${qs(sort)}`, { token: session.token }));
  }

  useEffect(() => { load().catch(console.error); }, [JSON.stringify(sort)]);

  async function updatePassword(event) {
    event.preventDefault();
    setNotice("");
    try {
      await api("/api/auth/password", { token: session.token, method: "PUT", body: { password } });
      setPassword("");
      setNotice("Password updated.");
    } catch (error) {
      setNotice(error.message || formatErrors(error.errors));
    }
  }

  return (
    <>
      <Header title="Store Owner Dashboard" subtitle="Track your store ratings and the users who submitted them." />
      <PasswordPanel password={password} setPassword={setPassword} notice={notice} onSubmit={updatePassword} />
      <div className="metrics">
        {data.stores.map((store) => (
          <Metric key={store.id} icon={<BarChart3 />} label={store.name} value={store.average_rating || "No ratings"} />
        ))}
      </div>
      <DataPanel title="Submitted Ratings">
        <Table columns={["store_name", "name", "email", "address", "score"]} rows={data.ratings} sort={sort} setSort={setSort} />
      </DataPanel>
    </>
  );
}

function CreateUser({ token, onCreated }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", address: "", role: "USER" });
  return <CreateCard title="Add User" icon={<Plus />} onSubmit={async () => {
    await api("/api/admin/users", { token, method: "POST", body: form });
    setForm({ name: "", email: "", password: "", address: "", role: "USER" });
    onCreated();
  }}>
    <Field label="Name" value={form.name} onChange={(name) => setForm({ ...form, name })} />
    <Field label="Email" value={form.email} onChange={(email) => setForm({ ...form, email })} />
    <Field label="Address" value={form.address} onChange={(address) => setForm({ ...form, address })} />
    <Field label="Password" type="password" value={form.password} onChange={(password) => setForm({ ...form, password })} />
    <label>Role<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="USER">Normal User</option><option value="ADMIN">Admin</option><option value="OWNER">Store Owner</option></select></label>
  </CreateCard>;
}

function CreateStore({ token, onCreated }) {
  const [form, setForm] = useState({ name: "", email: "", address: "", ownerId: "" });
  return <CreateCard title="Add Store" icon={<Building2 />} onSubmit={async () => {
    await api("/api/admin/stores", { token, method: "POST", body: form });
    setForm({ name: "", email: "", address: "", ownerId: "" });
    onCreated();
  }}>
    <Field label="Name" value={form.name} onChange={(name) => setForm({ ...form, name })} />
    <Field label="Email" value={form.email} onChange={(email) => setForm({ ...form, email })} />
    <Field label="Address" value={form.address} onChange={(address) => setForm({ ...form, address })} />
    <Field label="Owner ID" value={form.ownerId} onChange={(ownerId) => setForm({ ...form, ownerId })} />
  </CreateCard>;
}

function CreateCard({ title, icon, children, onSubmit }) {
  const [message, setMessage] = useState("");
  async function submit(event) {
    event.preventDefault();
    setMessage("");
    try {
      await onSubmit();
      setMessage("Created successfully.");
    } catch (error) {
      setMessage(error.message || formatErrors(error.errors));
    }
  }
  return <form className="card form" onSubmit={submit}><h2>{icon}{title}</h2>{children}{message && <p className="notice">{message}</p>}<button className="primary">Create</button></form>;
}

function PasswordPanel({ password, setPassword, notice, onSubmit }) {
  return <form className="inlinePanel" onSubmit={onSubmit}>
    <Field label="New Password" type="password" value={password} onChange={setPassword} />
    <button className="primary">Update Password</button>
    {notice && <p className="notice">{notice}</p>}
  </form>;
}

function DataPanel({ title, filters = [], values = {}, onFilter = () => {}, children }) {
  return (
    <section className="panel">
      <div className="panelTop">
        <h2>{title}</h2>
        {filters.length > 0 && <div className="filters"><Search size={18} />{filters.map((filter) => (
          <input key={filter} placeholder={titleCase(filter)} value={values[filter] || ""} onChange={(e) => onFilter({ ...values, [filter]: e.target.value })} />
        ))}</div>}
      </div>
      <div className="tableWrap">{children}</div>
    </section>
  );
}

function Table({ columns, rows, sort, setSort }) {
  return <table><thead><tr>{columns.map((column) => <SortableTh key={column} column={column} sort={sort} setSort={setSort} />)}</tr></thead><tbody>{rows.map((row) => <tr key={row.id}>{columns.map((column) => <td key={column}>{display(row[column])}</td>)}</tr>)}</tbody></table>;
}

function SortableTh({ column, sort, setSort }) {
  const active = sort.sortBy === column;
  return <th><button className="sortButton" onClick={() => setSort({ sortBy: column, sortDir: active && sort.sortDir === "asc" ? "desc" : "asc" })}>{titleCase(column)} {active ? (sort.sortDir === "asc" ? "↑" : "↓") : ""}</button></th>;
}

function RatingPicker({ value, onChange }) {
  return <div className="stars">{[1, 2, 3, 4, 5].map((score) => <button key={score} title={`${score} stars`} onClick={() => onChange(score)} className={score <= value ? "selected" : ""}><Star size={18} fill="currentColor" /></button>)}</div>;
}

function Metric({ icon, label, value }) {
  return <article className="metric"><div>{icon}</div><span>{label}</span><strong>{value}</strong></article>;
}

function Header({ title, subtitle }) {
  return <header className="pageHeader"><h1>{title}</h1><p>{subtitle}</p></header>;
}

function Field({ label, value, onChange, type = "text" }) {
  return <label>{label}<input type={type} value={value} onChange={(e) => onChange(e.target.value)} /></label>;
}

function qs(values) {
  return new URLSearchParams(Object.entries(values).filter(([, value]) => value !== undefined && value !== "")).toString();
}

function titleCase(value) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatErrors(errors = {}) {
  return Object.values(errors).join(" ");
}

function display(value) {
  return value ?? "-";
}

createRoot(document.getElementById("root")).render(<App />);
