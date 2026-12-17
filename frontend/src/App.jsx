import { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "./api.js";

function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Karachi"
  });
}

function pakistanDateTime(value) {
  if (!value) return "";
  return new Date(value).toLocaleString("sv-SE", { timeZone: "Asia/Karachi" }).replace(" ", "T").slice(0, 16);
}

function Protected({ roles, user, children }) {
  if (!user) return <Navigate to="/signin" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function Message({ error, success }) {
  if (!error && !success) return null;
  return <div className={error ? "message error" : "message success"}>{error || success}</div>;
}

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("user");
    return saved ? JSON.parse(saved) : null;
  });
  const navigate = useNavigate();

  function signOut() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    navigate("/signin");
  }

  return (
    <div>
      <nav className="nav">
        <Link className="brand" to="/">University Technology Festival</Link>
        <div className="nav-links">
          <Link to="/">Home</Link>
          <Link to="/events">Events</Link>
          {!user && <><Link to="/register">Register</Link><Link to="/signin">Sign In</Link></>}
          {user?.role === "participant" && <>
            <Link to="/participant/dashboard">Participant Dashboard</Link>
            <Link to="/profile">My Profile</Link>
          </>}
          {user?.role === "organizer" && <>
            <Link to="/organizer/dashboard">Organizer Dashboard</Link>
            <Link to="/organizer/events">Manage Events</Link>
          </>}
          {user?.role === "admin" && <>
            <Link to="/admin/dashboard">Admin Dashboard</Link>
            <Link to="/users">Users</Link>
          </>}
          {user && <button className="link-button" onClick={signOut}>Sign Out</button>}
        </div>
      </nav>

      <main className="container">
        <Routes>
          <Route path="/" element={<Home user={user} />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/:code" element={<EventDetails user={user} />} />
          <Route path="/signin" element={<SignIn setUser={setUser} />} />
          <Route path="/register" element={<Register setUser={setUser} />} />
          <Route path="/participant/dashboard" element={<Protected roles={["participant"]} user={user}><ParticipantDashboard /></Protected>} />
          <Route path="/profile" element={<Protected roles={["participant"]} user={user}><MyProfile /></Protected>} />
          <Route path="/organizer/dashboard" element={<Protected roles={["organizer"]} user={user}><OrganizerDashboard /></Protected>} />
          <Route path="/organizer/events" element={<Protected roles={["organizer"]} user={user}><ManageEvents /></Protected>} />
          <Route path="/admin/dashboard" element={<Protected roles={["admin"]} user={user}><AdminDashboard /></Protected>} />
          <Route path="/users" element={<Protected roles={["admin"]} user={user}><Users /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function Home({ user }) {
  const [data, setData] = useState(null);
  const [judge, setJudge] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/home").then(setData).catch((err) => setError(err.message));
    if (user?.role === "judge") {
      api("/api/judge/identity").then(setJudge).catch((err) => setError(err.message));
    }
  }, [user]);

  return (
    <section>
      <h1>Home</h1>
      <Message error={error} />
      {judge && <div className="card"><h2>Judge Account Identity</h2><p>Name: {judge.judge.name}</p><p>Email: {judge.judge.email}</p><p>Role: {judge.judge.role}</p></div>}
      {data ? (
        <>
          <div className="card">
            <h2>{data.festival.title}</h2>
            <p><strong>First Date:</strong> {formatDate(data.festival.firstDate)}</p>
            <p><strong>Current Festival Time:</strong> {formatDate(data.festival.festivalClock)}</p>
            <p><strong>Profile ID:</strong> {user?.id || "Visitor"}</p>
            <p><strong>Total Published Events:</strong> {data.publishedEventCount}</p>
          </div>
          <h2>Next Three Registration Deadlines</h2>
          {data.upcomingDeadlines.length === 0 ? <p>No upcoming deadlines.</p> : (
            <div className="grid">
              {data.upcomingDeadlines.map((event) => (
                <Link className="card" key={event._id} to={`/events/${event.eventCode}`}>
                  <strong>{event.eventCode}</strong>
                  <h3>{event.title}</h3>
                  <p>Closing: {formatDate(event.closingTime)}</p>
                </Link>
              ))}
            </div>
          )}
        </>
      ) : <p>{error ? "" : "Loading..."}</p>}
      <div className="actions"><Link className="button" to="/events">Browse Events</Link>{!user && <><Link className="button" to="/register">Register</Link><Link className="button secondary" to="/signin">Sign In</Link></>}</div>
    </section>
  );
}

function Events() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const search = params.get("search") || "";
  const format = params.get("format") || "";
  const state = params.get("state") || "";
  const sortBy = params.get("sortBy") || "";
  const order = params.get("order") || "asc";
  const page = params.get("page") || "1";

  useEffect(() => {
    const query = new URLSearchParams();
    if (search) query.set("search", search);
    if (format) query.set("format", format);
    if (state) query.set("state", state);
    if (sortBy) query.set("sortBy", sortBy);
    if (sortBy) query.set("order", order);
    if (page) query.set("page", page);
    api(`/api/events${query.toString() ? `?${query}` : ""}`)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [search, format, state, sortBy, order, page]);

  function updateFilter(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    next.set("page", "1");
    setParams(next);
  }

  function clearFilters() {
    setParams({});
  }

  return (
    <section>
      <h1>Events</h1>
      <Message error={error} />
      <div className="filter-grid">
        <label>Search<input value={search} onChange={(event) => updateFilter("search", event.target.value)} /></label>
        <label>Format<select value={format} onChange={(event) => updateFilter("format", event.target.value)}><option value="">All</option><option>Workshop</option><option>Competition</option></select></label>
        <label>State<select value={state} onChange={(event) => updateFilter("state", event.target.value)}><option value="">All</option><option>Open</option><option>Closed</option><option>Upcoming</option></select></label>
        <label>Sort<select value={sortBy} onChange={(event) => updateFilter("sortBy", event.target.value)}><option value="">Default</option><option value="fee">Fee</option><option value="closingTime">Closing Time</option></select></label>
        <label>Direction<select value={order} onChange={(event) => updateFilter("order", event.target.value)}><option value="asc">Ascending</option><option value="desc">Descending</option></select></label>
        <button type="button" className="secondary" onClick={clearFilters}>Clear Filters</button>
      </div>
      {data && <p><strong>Total matching count:</strong> {data.totalResults}</p>}
      {data?.events.length === 0 ? <p className="empty-state">No matching events.</p> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Code</th><th>Title</th><th>Format</th><th>Fee</th><th>Closing Time</th><th>State</th></tr></thead>
            <tbody>{data?.events.map((event) => (
              <tr key={event._id}>
                <td><Link to={`/events/${event.eventCode}`}><strong>{event.eventCode}</strong></Link></td>
                <td>{event.title}</td><td>{event.format}</td><td>PKR {event.fee}</td><td>{formatDate(event.closingTime)}</td><td>{event.state}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {data && data.totalPages > 1 && <div className="actions">
        <button className="secondary" disabled={Number(page) <= 1} onClick={() => updateFilter("page", String(Number(page) - 1))}>Previous</button>
        <span>Page {data.currentPage} of {data.totalPages}</span>
        <button disabled={Number(page) >= data.totalPages} onClick={() => updateFilter("page", String(Number(page) + 1))}>Next</button>
      </div>}
    </section>
  );
}

function EventDetails({ user }) {
  const { code } = useParams();
  const [data, setData] = useState(null);
  const [teamName, setTeamName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    api(`/api/events/code/${code}`).then(setData).catch((err) => setError(err.message));
  }, [code]);

  async function register() {
    setError("");
    setSuccess("");
    try {
      await api("/api/registrations", {
        method: "POST",
        body: JSON.stringify({ eventId: data.event._id, teamName })
      });
      setSuccess("Registration successful.");
    } catch (err) {
      setError(err.message);
    }
  }

  if (error && !data) return <section><h1>Event Details</h1><Message error={error} /></section>;
  if (!data) return <section><h1>Event Details</h1><p>Loading...</p></section>;
  const event = data.event;
  return (
    <section>
      <h1>Event Details</h1>
      <Message error={error} success={success} />
      <div className="card">
        <p><strong>Event Code:</strong> {event.eventCode}</p>
        <h2>{event.title}</h2>
        <p>{event.description}</p>
        <p><strong>Format:</strong> {event.format}</p>
        <p><strong>Capacity:</strong> {event.capacity}</p>
        <p><strong>Fee:</strong> PKR {event.fee}</p>
        <p><strong>Opening Time:</strong> {formatDate(event.openingTime)}</p>
        <p><strong>Closing Time:</strong> {formatDate(event.closingTime)}</p>
        <p><strong>Organizer:</strong> {event.organizer?.name}</p>
        <p><strong>Registration State:</strong> {data.state}</p>
      </div>
      {user?.role === "participant" && data.state === "Open" && (
        <div className="card">
          {event.format === "Competition" && <label>Team Name<input value={teamName} onChange={(event) => setTeamName(event.target.value)} /></label>}
          <button onClick={register}>Register</button>
        </div>
      )}
    </section>
  );
}

function SignIn({ setUser }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    try {
      const data = await api("/api/auth/login", { method: "POST", body: JSON.stringify(form) });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setUser(data.user);
      if (data.user.role === "participant") navigate("/participant/dashboard");
      else if (data.user.role === "organizer") navigate("/organizer/dashboard");
      else if (data.user.role === "admin") navigate("/admin/dashboard");
      else navigate("/");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="narrow">
      <h1>Sign In</h1>
      <Message error={error} />
      <form onSubmit={submit}>
        <label>Email<input name="email" type="email" value={form.email} onChange={change} required /></label>
        <label>Password<input name="password" type="password" value={form.password} onChange={change} required /></label>
        <button type="submit">Sign In</button>
      </form>
    </section>
  );
}

function Register({ setUser }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", university: "", academicDivision: "A" });
  const [error, setError] = useState("");

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    try {
      const data = await api("/api/auth/register", { method: "POST", body: JSON.stringify(form) });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setUser(data.user);
      navigate("/participant/dashboard");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="narrow">
      <h1>Register</h1>
      <Message error={error} />
      <form onSubmit={handleSubmit}>
        <label>Name<input name="name" value={form.name} onChange={change} required /></label>
        <label>Email<input name="email" type="email" value={form.email} onChange={change} required /></label>
        <label>Password<input name="password" type="password" value={form.password} onChange={change} required /></label>
        <label>University<input name="university" value={form.university} onChange={change} required /></label>
        <label>Academic Division<select name="academicDivision" value={form.academicDivision} onChange={change}><option>A</option><option>B</option><option>C</option></select></label>
        <button type="submit">Register</button>
      </form>
    </section>
  );
}

function ParticipantDashboard() {
  const [data, setData] = useState(null);
  const [registrations, setRegistrations] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/dashboard/participant").then(setData).catch((err) => setError(err.message));
    api("/api/registrations/my-registrations").then(setRegistrations).catch((err) => setError(err.message));
  }, []);

  return (
    <section>
      <h1>Participant Dashboard</h1>
      <Message error={error} />
      {data && <>
        <p><strong>Current Festival Time:</strong> {formatDate(data.festivalClock)}</p>
        <h2>Open Events</h2>
        {data.openEvents.length === 0 ? <p>No open events.</p> : <div className="grid">{data.openEvents.map((event) => <Link className="card" key={event._id} to={`/events/${event.eventCode}`}><strong>{event.eventCode}</strong><h3>{event.title}</h3></Link>)}</div>}
      </>}
      {registrations && <><h2>My Registrations</h2>{registrations.registrations.length === 0 ? <p>No registrations.</p> : <div className="grid">{registrations.registrations.map((item) => <div className="card" key={item._id}><strong>{item.event?.eventCode}</strong><h3>{item.event?.title}</h3>{item.teamName && <p>Team: {item.teamName}</p>}</div>)}</div>}</>}
    </section>
  );
}

function MyProfile() {
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState("");
  const [university, setUniversity] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    api("/api/users/profile").then((data) => {
      setProfile(data);
      setName(data.name);
      setUniversity(data.university);
    }).catch((err) => setError(err.message));
  }, []);

  async function save(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    try {
      const data = await api("/api/users/profile", { method: "PUT", body: JSON.stringify({ name, university }) });
      setProfile(data.user);
      setSuccess("Save successful.");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="narrow">
      <h1>My Profile</h1>
      <Message error={error} success={success} />
      {profile && <form onSubmit={save}>
        <p><strong>Profile ID:</strong> {profile._id}</p>
        <p><strong>Email:</strong> {profile.email}</p>
        <p><strong>Academic Division:</strong> {profile.academicDivision}</p>
        <label>Name<input value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label>University<input value={university} onChange={(event) => setUniversity(event.target.value)} /></label>
        <button type="submit">Save</button>
      </form>}
    </section>
  );
}

function OrganizerDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/dashboard/organizer").then(setData).catch((err) => setError(err.message));
  }, []);

  return (
    <section>
      <h1>Organizer Dashboard</h1>
      <Message error={error} />
      {data && <>
        <p><strong>Current Festival Time:</strong> {formatDate(data.festivalClock)}</p>
        <div className="grid">
          {Object.entries(data.counts).map(([key, value]) => <div className="card" key={key}><strong>{key}</strong><h2>{value}</h2></div>)}
        </div>
      </>}
    </section>
  );
}

function ManageEvents() {
  const empty = { eventCode: "", title: "", description: "", format: "Workshop", capacity: 1, fee: 0, openingTime: "", closingTime: "" };
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load(query = "") {
    try {
      const data = await api(`/api/events/my-events${query ? `?search=${encodeURIComponent(query)}` : ""}`);
      setEvents(data.events);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => { load(); }, []);

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function create(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    try {
      const body = {
        ...form,
        openingTime: `${form.openingTime}:00+05:00`,
        closingTime: `${form.closingTime}:00+05:00`
      };
      await api("/api/events", { method: "POST", body: JSON.stringify(body) });
      setForm(empty);
      setSuccess("Event created successfully.");
      await load(search);
    } catch (err) {
      setError(err.message);
    }
  }

  function beginEdit(event) {
    setEditing(event);
    setForm({
      title: event.title,
      description: event.description,
      format: event.format,
      capacity: event.capacity,
      fee: event.fee,
      openingTime: pakistanDateTime(event.openingTime),
      closingTime: pakistanDateTime(event.closingTime)
    });
  }

  async function save() {
    setError("");
    setSuccess("");
    try {
      const body = { ...form };
      if (form.openingTime) body.openingTime = `${form.openingTime}:00+05:00`;
      if (form.closingTime) body.closingTime = `${form.closingTime}:00+05:00`;
      await api(`/api/events/${editing._id}`, { method: "PUT", body: JSON.stringify(body) });
      setEditing(null);
      setForm(empty);
      setSuccess("Save successful.");
      await load(search);
    } catch (err) {
      setError(err.message);
    }
  }

  async function publish(event) {
    setError("");
    setSuccess("");
    try {
      await api(`/api/events/${event._id}/publish`, { method: "PUT", body: "{}" });
      setSuccess("Publish successful.");
      await load(search);
    } catch (err) {
      setError(err.message);
    }
  }

  async function unpublish(event) {
    setError("");
    setSuccess("");
    try {
      await api(`/api/events/${event._id}/unpublish`, { method: "PUT", body: "{}" });
      setSuccess("Unpublish successful.");
      await load(search);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h1>Manage Events</h1>
      <Message error={error} success={success} />
      <div className="actions">
        <label>Search owned events<input value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <button type="button" className="secondary" onClick={() => load(search)}>Search</button>
      </div>
      <div className="grid">
        {events.map((event) => <div className="card" key={event._id}>
          <strong>{event.eventCode}</strong><h3>{event.title}</h3>
          <p>{event.format} | {event.state}</p>
          <p>Closing: {formatDate(event.closingTime)}</p>
          <div className="actions"><button type="button" className="secondary" onClick={() => beginEdit(event)}>Edit</button>{event.isPublished ? <button type="button" onClick={() => unpublish(event)}>Unpublish</button> : <button type="button" onClick={() => publish(event)}>Publish</button>}</div>
        </div>)}
      </div>
      {editing ? (
        <div className="card">
          <h2>Edit {editing.eventCode}</h2>
          <EventForm form={form} change={change} onSubmit={(event) => { event.preventDefault(); save(); }} submitLabel="Save" />
          <button type="button" className="secondary" onClick={() => { setEditing(null); setForm(empty); }}>Cancel</button>
        </div>
      ) : (
        <div className="card">
          <h2>Create Event</h2>
          <EventForm form={form} change={change} onSubmit={create} submitLabel="Create Event" />
        </div>
      )}
    </section>
  );
}

function EventForm({ form, change, onSubmit, submitLabel }) {
  return (
    <form onSubmit={onSubmit}>
      {"eventCode" in form && <label>Event Code<input name="eventCode" value={form.eventCode} onChange={change} required /></label>}
      <label>Title<input name="title" value={form.title} onChange={change} required /></label>
      <label>Description<textarea name="description" value={form.description} onChange={change} required /></label>
      <label>Format<select name="format" value={form.format} onChange={change}><option>Workshop</option><option>Competition</option></select></label>
      <label>Capacity<input name="capacity" type="number" min="1" max="22" value={form.capacity} onChange={change} required /></label>
      <label>Fee<input name="fee" type="number" min="0" max="5000" value={form.fee} onChange={change} required /></label>
      <label>Opening Time<input name="openingTime" type="datetime-local" value={form.openingTime} onChange={change} required /></label>
      <label>Closing Time<input name="closingTime" type="datetime-local" value={form.closingTime} onChange={change} required /></label>
      <button type="submit">{submitLabel}</button>
    </form>
  );
}

function AdminDashboard() {
  const [data, setData] = useState(null);
  const [festival, setFestival] = useState({ title: "", firstDate: "", festivalClock: "" });
  const [clock, setClock] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load() {
    try {
      const result = await api("/api/dashboard/admin");
      setData(result);
      if (result.festival) {
        setFestival({
          title: result.festival.title || "",
          firstDate: pakistanDateTime(result.festival.firstDate).slice(0, 10),
          festivalClock: pakistanDateTime(result.festival.festivalClock)
        });
        setClock(pakistanDateTime(result.festival.festivalClock));
      }
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => { load(); }, []);

  async function configure(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    try {
      await api("/api/festival/configure", {
        method: "POST",
        body: JSON.stringify({
          title: festival.title,
          firstDate: `${festival.firstDate}T00:00:00+05:00`,
          festivalClock: `${festival.festivalClock}:00+05:00`
        })
      });
      setSuccess("Festival configured successfully.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function advance(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    try {
      await api("/api/festival/advance-clock", {
        method: "PUT",
        body: JSON.stringify({ newTime: `${clock}:00+05:00` })
      });
      setSuccess("Advance Clock successful.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h1>Admin Dashboard</h1>
      <Message error={error} success={success} />
      {data && <>
        {data.festival && <p><strong>Current Festival Time:</strong> {formatDate(data.festival.festivalClock)}</p>}
        <div className="grid">
          {Object.entries(data.userCounts).map(([key, value]) => <div className="card" key={key}><strong>{key}</strong><h2>{value}</h2></div>)}
          {Object.entries(data.eventCounts).map(([key, value]) => <div className="card" key={key}><strong>{key}</strong><h2>{value}</h2></div>)}
        </div>
      </>}
      <div className="card">
        <h2>Configure Festival</h2>
        <form onSubmit={configure}>
          <label>Title<input value={festival.title} onChange={(event) => setFestival({ ...festival, title: event.target.value })} required /></label>
          <label>First Date<input type="date" value={festival.firstDate} onChange={(event) => setFestival({ ...festival, firstDate: event.target.value })} required /></label>
          <label>Festival Clock<input type="datetime-local" value={festival.festivalClock} onChange={(event) => setFestival({ ...festival, festivalClock: event.target.value })} required /></label>
          <button type="submit">Save</button>
        </form>
      </div>
      <div className="card">
        <h2>Festival Clock</h2>
        <form onSubmit={advance}>
          <label>New Festival Time<input type="datetime-local" value={clock} onChange={(event) => setClock(event.target.value)} required /></label>
          <button type="submit">Advance Clock</button>
        </form>
      </div>
    </section>
  );
}

function Users() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "organizer" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load() {
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (role) params.set("role", role);
      const data = await api(`/api/users${params.toString() ? `?${params}` : ""}`);
      setUsers(data.users);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => { load(); }, [role]);

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function createUser(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    try {
      await api("/api/users/create", { method: "POST", body: JSON.stringify(form) });
      setForm({ name: "", email: "", password: "", role: "organizer" });
      setSuccess("Create User successful.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h1>Users</h1>
      <Message error={error} success={success} />
      <div className="filter-grid">
        <label>Name or Email<input value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <label>Role<select value={role} onChange={(event) => setRole(event.target.value)}><option value="">All</option><option>participant</option><option>organizer</option><option>judge</option><option>admin</option></select></label>
        <button type="button" onClick={load}>Search</button>
      </div>
      <div className="table-wrap">
        <table><thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead><tbody>{users.map((item) => <tr key={item._id}><td>{item.name}</td><td>{item.email}</td><td>{item.role}</td></tr>)}</tbody></table>
      </div>
      <div className="card">
        <h2>Create User</h2>
        <form onSubmit={createUser}>
          <label>Name<input name="name" value={form.name} onChange={change} required /></label>
          <label>Email<input name="email" type="email" value={form.email} onChange={change} required /></label>
          <label>Password<input name="password" type="password" value={form.password} onChange={change} required /></label>
          <label>Role<select name="role" value={form.role} onChange={change}><option value="organizer">Organizer</option><option value="judge">Judge</option></select></label>
          <button type="submit">Create User</button>
        </form>
      </div>
    </section>
  );
}
