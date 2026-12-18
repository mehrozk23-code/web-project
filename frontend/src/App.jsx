
import React from "react";
import { useEffect, useState } from "react";
import {
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useParams,
  useSearchParams
} from "react-router-dom";
import { api } from "./api.js";

function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Karachi"
  });
}

function toPakistanInput(value) {
  if (!value) return "";
  return new Date(value)
    .toLocaleString("sv-SE", { timeZone: "Asia/Karachi" })
    .replace(" ", "T")
    .slice(0, 16);
}

function getSavedUser() {
  try {
    const value = localStorage.getItem("user");
    return value ? JSON.parse(value) : null;
  } catch {
    localStorage.removeItem("user");
    return null;
  }
}

function Alert({ error, success }) {
  if (!error && !success) return null;
  return (
    <div className={`alert ${error ? "alert-error" : "alert-success"}`} role="alert">
      {error || success}
    </div>
  );
}

function Loading() {
  return <div className="loading" role="status">Loading...</div>;
}

function EmptyState({ text }) {
  return <div className="empty-state">{text}</div>;
}

function Protected({ roles, user, children }) {
  if (!user) return <Navigate to="/signin" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const [user, setUser] = useState(getSavedUser);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    function expireSession() {
      setUser(null);
      navigate("/signin");
    }

    window.addEventListener("auth:expired", expireSession);
    return () => window.removeEventListener("auth:expired", expireSession);
  }, [navigate]);

  function signOut() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setMenuOpen(false);
    navigate("/signin");
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/" onClick={closeMenu}>
          <span className="brand-mark">UT</span>
          <span>University Technology Festival</span>
        </Link>
        <button
          className="menu-button"
          type="button"
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          Menu
        </button>
        <nav className={`nav-links ${menuOpen ? "nav-open" : ""}`}>
          <Link to="/" onClick={closeMenu}>Home</Link>
          <Link to="/events" onClick={closeMenu}>Events</Link>
          {!user && (
            <>
              <Link to="/register" onClick={closeMenu}>Register</Link>
              <Link className="nav-primary" to="/signin" onClick={closeMenu}>Sign In</Link>
            </>
          )}
          {user?.role === "participant" && (
            <>
              <Link to="/participant/dashboard" onClick={closeMenu}>Participant Dashboard</Link>
              <Link to="/profile" onClick={closeMenu}>My Profile</Link>
            </>
          )}
          {user?.role === "organizer" && (
            <>
              <Link to="/organizer/dashboard" onClick={closeMenu}>Organizer Dashboard</Link>
              <Link to="/organizer/events" onClick={closeMenu}>Manage Events</Link>
            </>
          )}
          {user?.role === "admin" && (
            <>
              <Link to="/admin/dashboard" onClick={closeMenu}>Admin Dashboard</Link>
              <Link to="/users" onClick={closeMenu}>Users</Link>
            </>
          )}
          {user?.role === "judge" && <span className="nav-identity">Judge: {user.name}</span>}
          {user && <button className="signout-button" type="button" onClick={signOut}>Sign Out</button>}
        </nav>
      </header>

      <main className="container">
        <Routes>
          <Route path="/" element={<Home user={user} />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/:code" element={<EventDetails user={user} />} />
          <Route path="/signin" element={<SignIn setUser={setUser} />} />
          <Route path="/register" element={<Register setUser={setUser} />} />
          <Route
            path="/participant/dashboard"
            element={<Protected roles={["participant"]} user={user}><ParticipantDashboard /></Protected>}
          />
          <Route
            path="/profile"
            element={<Protected roles={["participant"]} user={user}><MyProfile /></Protected>}
          />
          <Route
            path="/organizer/dashboard"
            element={<Protected roles={["organizer"]} user={user}><OrganizerDashboard /></Protected>}
          />
          <Route
            path="/organizer/events"
            element={<Protected roles={["organizer"]} user={user}><ManageEvents /></Protected>}
          />
          <Route
            path="/admin/dashboard"
            element={<Protected roles={["admin"]} user={user}><AdminDashboard /></Protected>}
          />
          <Route
            path="/users"
            element={<Protected roles={["admin"]} user={user}><Users /></Protected>}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function Home({ user }) {
  const [data, setData] = useState(null);
  const [judge, setJudge] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);

    api("/api/home")
      .then((result) => active && setData(result))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));

    if (user?.role === "judge") {
      api("/api/judge/identity")
        .then((result) => active && setJudge(result.judge))
        .catch((err) => active && setError(err.message));
    }

    return () => {
      active = false;
    };
  }, [user]);

  return (
    <section>
      <div className="page-heading">
        <div>
          <span className="eyebrow">University Technology Festival</span>
          <h1>Home</h1>
        </div>
      </div>
      <Alert error={error} />
      {loading ? <Loading /> : data ? (
        <>
          {judge && (
            <div className="identity-banner">
              <strong>Judge Account Identity</strong>
              <span>{judge.name}</span>
              <span>{judge.email}</span>
              <span className="role-chip">{judge.role}</span>
            </div>
          )}
          <div className="hero-card">
            <div>
              <span className="eyebrow light">Festival</span>
              <h2>{data.festival.title}</h2>
              <p>Festival clock: <strong>{formatDate(data.festival.festivalClock)}</strong></p>
            </div>
            <div className="hero-stats">
              <div><span>Published Events</span><strong>{data.publishedEventCount}</strong></div>
              <div><span>Profile ID</span><strong>{user?.id || "Visitor"}</strong></div>
            </div>
          </div>
          <div className="section-heading">
            <div>
              <span className="eyebrow">Upcoming deadlines</span>
              <h2>Next Three Registration Deadlines</h2>
            </div>
            <Link className="button secondary-button" to="/events">Browse Events</Link>
          </div>
          {data.upcomingDeadlines.length === 0 ? (
            <EmptyState text="No upcoming registration deadlines." />
          ) : (
            <div className="card-grid">
              {data.upcomingDeadlines.map((event) => (
                <Link className="event-card" key={event._id} to={`/events/${event.eventCode}`}>
                  <div className="event-card-top">
                    <span className="event-code">{event.eventCode}</span>
                    <span className="format-chip">{event.format}</span>
                  </div>
                  <h3>{event.title}</h3>
                  <p><span>Closing</span><strong>{formatDate(event.closingTime)}</strong></p>
                </Link>
              ))}
            </div>
          )}
          {!user && (
            <div className="home-actions">
              <Link className="button" to="/register">Register</Link>
              <Link className="button secondary-button" to="/signin">Sign In</Link>
            </div>
          )}
        </>
      ) : <EmptyState text="Festival information is not available." />}
    </section>
  );
}

function Events() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const search = params.get("search") || "";
  const format = params.get("format") || "";
  const state = params.get("state") || "";
  const sortBy = params.get("sortBy") || "";
  const order = params.get("order") || "asc";
  const page = params.get("page") || "1";

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    const query = new URLSearchParams();
    if (search.trim()) query.set("search", search.trim());
    if (format) query.set("format", format);
    if (state) query.set("state", state);
    if (sortBy) query.set("sortBy", sortBy);
    if (sortBy) query.set("order", order);
    if (page) query.set("page", page);

    api(`/api/events?${query}`)
      .then((result) => active && setData(result))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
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
      <div className="page-heading">
        <div>
          <span className="eyebrow">Festival catalog</span>
          <h1>Events</h1>
        </div>
      </div>
      <Alert error={error} />
      <div className="filter-panel">
        <label>
          Search
          <input
            value={search}
            placeholder="Search by title"
            onChange={(event) => updateFilter("search", event.target.value)}
          />
        </label>
        <label>
          Format
          <select value={format} onChange={(event) => updateFilter("format", event.target.value)}>
            <option value="">All Formats</option>
            <option value="Workshop">Workshop</option>
            <option value="Competition">Competition</option>
          </select>
        </label>
        <label>
          State
          <select value={state} onChange={(event) => updateFilter("state", event.target.value)}>
            <option value="">All States</option>
            <option value="Open">Open</option>
            <option value="Closed">Closed</option>
            <option value="Upcoming">Upcoming</option>
          </select>
        </label>
        <label>
          Sort
          <select value={sortBy} onChange={(event) => updateFilter("sortBy", event.target.value)}>
            <option value="">Default State Order</option>
            <option value="fee">Fee</option>
            <option value="closingTime">Closing Time</option>
          </select>
        </label>
        <label>
          Direction
          <select value={order} onChange={(event) => updateFilter("order", event.target.value)}>
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
        </label>
        <button className="button secondary-button filter-clear" type="button" onClick={clearFilters}>
          Clear Filters
        </button>
      </div>

      {loading ? <Loading /> : (
        <>
          {data && (
            <div className="result-summary">
              <strong>{data.totalResults}</strong>
              <span>matching event{data.totalResults === 1 ? "" : "s"}</span>
            </div>
          )}
          {!data || data.events.length === 0 ? (
            <EmptyState text="No events match the selected search and filters." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Title</th>
                    <th>Format</th>
                    <th>Fee</th>
                    <th>Closing Time</th>
                    <th>State</th>
                  </tr>
                </thead>
                <tbody>
                  {data.events.map((event) => (
                    <tr key={event._id}>
                      <td><Link className="table-code" to={`/events/${event.eventCode}`}>{event.eventCode}</Link></td>
                      <td><strong>{event.title}</strong></td>
                      <td><span className="format-chip">{event.format}</span></td>
                      <td>PKR {event.fee}</td>
                      <td>{formatDate(event.closingTime)}</td>
                      <td><span className={`state-chip state-${event.state.toLowerCase()}`}>{event.state}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {data && data.totalPages > 1 && (
            <div className="pagination">
              <button
                className="button secondary-button"
                type="button"
                disabled={Number(page) <= 1}
                onClick={() => updateFilter("page", String(Number(page) - 1))}
              >
                Previous
              </button>
              <span>Page {data.currentPage} of {data.totalPages}</span>
              <button
                className="button"
                type="button"
                disabled={Number(page) >= data.totalPages}
                onClick={() => updateFilter("page", String(Number(page) + 1))}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function EventDetails({ user }) {
  const { code } = useParams();
  const [data, setData] = useState(null);
  const [teamName, setTeamName] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api(`/api/events/code/${code}`)
      .then((result) => active && setData(result))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [code]);

  async function register() {
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      await api("/api/registrations", {
        method: "POST",
        body: JSON.stringify({
          eventId: data.event._id,
          teamName: teamName.trim()
        })
      });
      setSuccess("Registration successful.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <section><h1>Event Details</h1><Loading /></section>;
  }

  if (!data) {
    return <section><h1>Event Details</h1><Alert error={error} /></section>;
  }

  const event = data.event;
  return (
    <section>
      <div className="page-heading">
        <div>
          <span className="eyebrow">Event Details</span>
          <h1>{event.eventCode}</h1>
        </div>
        <Link className="button secondary-button" to="/events">Back to Events</Link>
      </div>
      <Alert error={error} success={success} />
      <div className="detail-layout">
        <article className="detail-card">
          <div className="detail-card-header">
            <div>
              <span className="event-code">{event.eventCode}</span>
              <h2>{event.title}</h2>
            </div>
            <span className={`state-chip state-${data.state.toLowerCase()}`}>{data.state}</span>
          </div>
          <p className="detail-description">{event.description}</p>
          <dl className="detail-grid">
            <div><dt>Format</dt><dd>{event.format}</dd></div>
            <div><dt>Capacity</dt><dd>{event.capacity}</dd></div>
            <div><dt>Entry Fee</dt><dd>PKR {event.fee}</dd></div>
            <div><dt>Opening Time</dt><dd>{formatDate(event.openingTime)}</dd></div>
            <div><dt>Closing Time</dt><dd>{formatDate(event.closingTime)}</dd></div>
            <div><dt>Organizer</dt><dd>{event.organizer?.name || "-"}</dd></div>
            <div><dt>Registration State</dt><dd>{data.state}</dd></div>
          </dl>
        </article>
        {user?.role === "participant" && data.state === "Open" && (
          <aside className="registration-card">
            <span className="eyebrow">Registration</span>
            <h2>Register for this event</h2>
            {event.format === "Competition" && (
              <label>
                Team Name
                <input value={teamName} onChange={(event) => setTeamName(event.target.value)} required />
              </label>
            )}
            <button className="button" type="button" onClick={register} disabled={submitting}>
              {submitting ? "Registering..." : "Register"}
            </button>
          </aside>
        )}
      </div>
    </section>
  );
}

function SignIn({ setUser }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: form.email.trim(),
          password: form.password
        })
      });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setUser(data.user);
      if (data.user.role === "participant") navigate("/participant/dashboard");
      else if (data.user.role === "organizer") navigate("/organizer/dashboard");
      else if (data.user.role === "admin") navigate("/admin/dashboard");
      else navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="auth-layout">
      <div className="auth-card">
        <span className="eyebrow">Account access</span>
        <h1>Sign In</h1>
        <Alert error={error} />
        <form onSubmit={submit}>
          <label>
            Email
            <input name="email" type="email" value={form.email} onChange={change} required autoComplete="email" />
          </label>
          <label>
            Password
            <input name="password" type="password" value={form.password} onChange={change} required autoComplete="current-password" />
          </label>
          <button className="button" type="submit" disabled={submitting}>
            {submitting ? "Signing In..." : "Sign In"}
          </button>
        </form>
        <p className="auth-link">New participant? <Link to="/register">Register</Link></p>
      </div>
    </section>
  );
}

function Register({ setUser }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    university: "",
    academicDivision: "A"
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await api("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          name: form.name.trim(),
          email: form.email.trim(),
          university: form.university.trim()
        })
      });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setUser(data.user);
      navigate("/participant/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="auth-layout">
      <div className="auth-card wide-auth-card">
        <span className="eyebrow">Create participant account</span>
        <h1>Register</h1>
        <Alert error={error} />
        <form className="form-grid" onSubmit={submit}>
          <label>Name<input name="name" value={form.name} onChange={change} required /></label>
          <label>Email<input name="email" type="email" value={form.email} onChange={change} required /></label>
          <label>Password<input name="password" type="password" minLength="6" value={form.password} onChange={change} required /></label>
          <label>University<input name="university" value={form.university} onChange={change} required /></label>
          <label>
            Academic Division
            <select name="academicDivision" value={form.academicDivision} onChange={change}>
              <option value="A">A</option>
              <option value="B">B</option>
              <option value="C">C</option>
            </select>
          </label>
          <button className="button form-submit" type="submit" disabled={submitting}>
            {submitting ? "Registering..." : "Register"}
          </button>
        </form>
        <p className="auth-link">Already registered? <Link to="/signin">Sign In</Link></p>
      </div>
    </section>
  );
}

function ParticipantDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [registrations, setRegistrations] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api("/api/dashboard/participant"),
      api("/api/registrations/my-registrations")
    ])
      .then(([dashboardData, registrationData]) => {
        if (!active) return;
        setDashboard(dashboardData);
        setRegistrations(registrationData);
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  return (
    <section>
      <div className="page-heading">
        <div><span className="eyebrow">Participant area</span><h1>Participant Dashboard</h1></div>
      </div>
      <Alert error={error} />
      {loading ? <Loading /> : dashboard ? (
        <>
          <div className="dashboard-summary">
            <div className="summary-card">
              <span>Current Festival Time</span>
              <strong>{formatDate(dashboard.festivalClock)}</strong>
            </div>
            <div className="summary-card">
              <span>Participant</span>
              <strong>{dashboard.participant?.name}</strong>
            </div>
            <div className="summary-card">
              <span>Registrations</span>
              <strong>{registrations?.count || 0}</strong>
            </div>
          </div>
          <div className="section-heading"><h2>Open Events</h2></div>
          {dashboard.openEvents.length === 0 ? (
            <EmptyState text="There are no open events at the current festival clock." />
          ) : (
            <div className="card-grid">
              {dashboard.openEvents.map((event) => (
                <Link className="event-card" key={event._id} to={`/events/${event.eventCode}`}>
                  <div className="event-card-top">
                    <span className="event-code">{event.eventCode}</span>
                    <span className="format-chip">{event.format}</span>
                  </div>
                  <h3>{event.title}</h3>
                  <p><span>Closing</span><strong>{formatDate(event.closingTime)}</strong></p>
                </Link>
              ))}
            </div>
          )}
          <div className="section-heading"><h2>My Registrations</h2></div>
          {!registrations || registrations.registrations.length === 0 ? (
            <EmptyState text="No registrations yet." />
          ) : (
            <div className="card-grid">
              {registrations.registrations.map((item) => (
                <div className="event-card" key={item._id}>
                  <div className="event-card-top">
                    <span className="event-code">{item.event?.eventCode}</span>
                    <span className="format-chip">{item.registrationType}</span>
                  </div>
                  <h3>{item.event?.title}</h3>
                  {item.teamName && <p><span>Team</span><strong>{item.teamName}</strong></p>}
                </div>
              ))}
            </div>
          )}
        </>
      ) : <EmptyState text="Participant dashboard is not available." />}
    </section>
  );
}

function MyProfile() {
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState("");
  const [university, setUniversity] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    api("/api/users/profile")
      .then((data) => {
        if (!active) return;
        setProfile(data);
        setName(data.name);
        setUniversity(data.university);
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  async function save(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      const data = await api("/api/users/profile", {
        method: "PUT",
        body: JSON.stringify({ name: name.trim(), university: university.trim() })
      });
      setProfile(data.user);
      setName(data.user.name);
      setUniversity(data.user.university);
      setSuccess("Save successful.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="narrow-page">
      <div className="page-heading"><div><span className="eyebrow">Participant account</span><h1>My Profile</h1></div></div>
      <Alert error={error} success={success} />
      {loading ? <Loading /> : profile ? (
        <form className="panel-form" onSubmit={save}>
          <div className="profile-facts">
            <div><span>Profile ID</span><strong>{profile._id}</strong></div>
            <div><span>Email</span><strong>{profile.email}</strong></div>
            <div><span>Academic Division</span><strong>{profile.academicDivision}</strong></div>
          </div>
          <label>Name<input value={name} onChange={(event) => setName(event.target.value)} required /></label>
          <label>University<input value={university} onChange={(event) => setUniversity(event.target.value)} required /></label>
          <button className="button" type="submit" disabled={submitting}>
            {submitting ? "Saving..." : "Save"}
          </button>
        </form>
      ) : <EmptyState text="Profile is not available." />}
    </section>
  );
}

function OrganizerDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api("/api/dashboard/organizer")
      .then((result) => active && setData(result))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  return (
    <section>
      <div className="page-heading">
        <div><span className="eyebrow">Organizer area</span><h1>Organizer Dashboard</h1></div>
      </div>
      <Alert error={error} />
      {loading ? <Loading /> : data ? (
        <>
          <div className="dashboard-summary">
            <div className="summary-card"><span>Current Festival Time</span><strong>{formatDate(data.festivalClock)}</strong></div>
            <div className="summary-card"><span>Organizer</span><strong>{data.organizer.name}</strong></div>
          </div>
          <div className="section-heading"><h2>Owned Event Counts</h2></div>
          <div className="count-grid">
            {Object.entries(data.counts).map(([key, value]) => (
              <div className="count-card" key={key}>
                <span>{key === "total" ? "Total" : key}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
        </>
      ) : <EmptyState text="Organizer dashboard is not available." />}
    </section>
  );
}

function ManageEvents() {
  const emptyForm = {
    eventCode: "",
    title: "",
    description: "",
    format: "Workshop",
    capacity: 1,
    fee: 0,
    openingTime: "",
    closingTime: ""
  };
  const [events, setEvents] = useState([]);
  const [festivalClock, setFestivalClock] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load(query = "") {
    setLoading(true);
    setError("");
    try {
      const [eventData, dashboardData] = await Promise.all([
        api(`/api/events/my-events${query.trim() ? `?search=${encodeURIComponent(query.trim())}` : ""}`),
        api("/api/dashboard/organizer")
      ]);
      setEvents(eventData.events);
      setFestivalClock(dashboardData.festivalClock);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function createEvent(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      await api("/api/events", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          eventCode: form.eventCode.trim().toUpperCase(),
          title: form.title.trim(),
          description: form.description.trim(),
          capacity: Number(form.capacity),
          fee: Number(form.fee),
          openingTime: `${form.openingTime}:00+05:00`,
          closingTime: `${form.closingTime}:00+05:00`
        })
      });
      setForm(emptyForm);
      setSuccess("Event created successfully.");
      await load(search);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function beginEdit(event) {
    setEditing(event);
    setSuccess("");
    setError("");
    setForm({
      eventCode: event.eventCode,
      title: event.title,
      description: event.description,
      format: event.format,
      capacity: event.capacity,
      fee: event.fee,
      openingTime: toPakistanInput(event.openingTime),
      closingTime: toPakistanInput(event.closingTime)
    });
  }

  async function saveEvent(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      const isOpenAfterOpening =
        editing.isPublished &&
        festivalClock &&
        new Date(festivalClock) >= new Date(editing.openingTime);

      const body = isOpenAfterOpening
        ? { title: form.title.trim(), description: form.description.trim() }
        : {
            title: form.title.trim(),
            description: form.description.trim(),
            format: form.format,
            capacity: Number(form.capacity),
            fee: Number(form.fee),
            openingTime: `${form.openingTime}:00+05:00`,
            closingTime: `${form.closingTime}:00+05:00`
          };

      await api(`/api/events/${editing._id}`, {
        method: "PUT",
        body: JSON.stringify(body)
      });
      setEditing(null);
      setForm(emptyForm);
      setSuccess("Save successful.");
      await load(search);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function publishEvent(event) {
    if (!window.confirm(`Publish ${event.eventCode}?`)) return;
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      await api(`/api/events/${event._id}/publish`, {
        method: "PUT",
        body: "{}"
      });
      setSuccess("Publish successful.");
      await load(search);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function unpublishEvent(event) {
    if (!window.confirm(`Unpublish ${event.eventCode}?`)) return;
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      await api(`/api/events/${event._id}/unpublish`, {
        method: "PUT",
        body: "{}"
      });
      setSuccess("Unpublish successful.");
      await load(search);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const publishedAndOpened =
    editing &&
    editing.isPublished &&
    festivalClock &&
    new Date(festivalClock) >= new Date(editing.openingTime);

  return (
    <section>
      <div className="page-heading">
        <div><span className="eyebrow">Organizer area</span><h1>Manage Events</h1></div>
      </div>
      <Alert error={error} success={success} />
      <div className="search-row">
        <label>
          Search owned events
          <input
            value={search}
            placeholder="Title or event code"
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && load(search)}
          />
        </label>
        <button className="button secondary-button" type="button" onClick={() => load(search)}>Search</button>
      </div>
      {loading ? <Loading /> : (
        <>
          {events.length === 0 ? (
            <EmptyState text="No owned events match this search." />
          ) : (
            <div className="card-grid">
              {events.map((event) => (
                <div className="event-card" key={event._id}>
                  <div className="event-card-top">
                    <span className="event-code">{event.eventCode}</span>
                    <span className={`state-chip state-${event.state.toLowerCase()}`}>{event.state}</span>
                  </div>
                  <h3>{event.title}</h3>
                  <p><span>Format</span><strong>{event.format}</strong></p>
                  <p><span>Closing</span><strong>{formatDate(event.closingTime)}</strong></p>
                  <div className="card-actions">
                    <button className="button secondary-button" type="button" onClick={() => beginEdit(event)}>Edit</button>
                    {event.isPublished ? (
                      <button className="button danger-button" type="button" disabled={submitting} onClick={() => unpublishEvent(event)}>Unpublish</button>
                    ) : (
                      <button className="button" type="button" disabled={submitting} onClick={() => publishEvent(event)}>Publish</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      {editing ? (
        <div className="form-panel">
          <div className="section-heading">
            <h2>Edit {editing.eventCode}</h2>
            {publishedAndOpened && <span className="restriction-note">Only title and description can be changed after opening.</span>}
          </div>
          <form className="form-grid" onSubmit={saveEvent}>
            <label>Title<input name="title" value={form.title} onChange={change} required /></label>
            <label>Description<textarea name="description" value={form.description} onChange={change} required /></label>
            {!publishedAndOpened && (
              <>
                <label>Event Code<input value={form.eventCode} disabled /></label>
                <label>Format<select name="format" value={form.format} onChange={change}><option>Workshop</option><option>Competition</option></select></label>
                <label>Capacity<input name="capacity" type="number" min="1" max="22" value={form.capacity} onChange={change} required /></label>
                <label>Fee<input name="fee" type="number" min="0" max="5000" value={form.fee} onChange={change} required /></label>
                <label>Opening Time<input name="openingTime" type="datetime-local" value={form.openingTime} onChange={change} required /></label>
                <label>Closing Time<input name="closingTime" type="datetime-local" value={form.closingTime} onChange={change} required /></label>
              </>
            )}
            <div className="form-actions">
              <button className="button" type="submit" disabled={submitting}>{submitting ? "Saving..." : "Save"}</button>
              <button className="button secondary-button" type="button" onClick={() => { setEditing(null); setForm(emptyForm); }}>Cancel</button>
            </div>
          </form>
        </div>
      ) : (
        <div className="form-panel">
          <div className="section-heading"><h2>Create Event</h2></div>
          <form className="form-grid" onSubmit={createEvent}>
            <label>Event Code<input name="eventCode" value={form.eventCode} onChange={change} pattern="[A-Za-z0-9]+" required /></label>
            <label>Title<input name="title" value={form.title} onChange={change} required /></label>
            <label>Description<textarea name="description" value={form.description} onChange={change} required /></label>
            <label>Format<select name="format" value={form.format} onChange={change}><option>Workshop</option><option>Competition</option></select></label>
            <label>Capacity<input name="capacity" type="number" min="1" max="22" value={form.capacity} onChange={change} required /></label>
            <label>Fee<input name="fee" type="number" min="0" max="5000" value={form.fee} onChange={change} required /></label>
            <label>Opening Time<input name="openingTime" type="datetime-local" value={form.openingTime} onChange={change} required /></label>
            <label>Closing Time<input name="closingTime" type="datetime-local" value={form.closingTime} onChange={change} required /></label>
            <button className="button form-submit" type="submit" disabled={submitting}>{submitting ? "Creating..." : "Create Event"}</button>
          </form>
        </div>
      )}
    </section>
  );
}

function AdminDashboard() {
  const [data, setData] = useState(null);
  const [festival, setFestival] = useState({ title: "", firstDate: "", festivalClock: "" });
  const [clock, setClock] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const result = await api("/api/dashboard/admin");
      setData(result);
      if (result.festival) {
        setFestival({
          title: result.festival.title || "",
          firstDate: toPakistanInput(result.festival.firstDate).slice(0, 10),
          festivalClock: toPakistanInput(result.festival.festivalClock)
        });
        setClock(toPakistanInput(result.festival.festivalClock));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function configure(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      await api("/api/festival/configure", {
        method: "POST",
        body: JSON.stringify({
          title: festival.title.trim(),
          firstDate: `${festival.firstDate}T00:00:00+05:00`,
          festivalClock: `${festival.festivalClock}:00+05:00`
        })
      });
      setSuccess("Festival configured successfully.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdvanceClock(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      await api("/api/festival/advance-clock", {
        method: "PUT",
        body: JSON.stringify({ newTime: `${clock}:00+05:00` })
      });
      setSuccess("Advance Clock successful.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <div className="page-heading">
        <div><span className="eyebrow">Administration</span><h1>Admin Dashboard</h1></div>
      </div>
      <Alert error={error} success={success} />
      {loading ? <Loading /> : data ? (
        <>
          {data.festival?.isConfigured && (
            <div className="dashboard-summary">
              <div className="summary-card"><span>Stored Festival Time</span><strong>{formatDate(data.festival.festivalClock)}</strong></div>
              <div className="summary-card"><span>Festival Dates Locked</span><strong>{data.festival.datesLocked ? "Yes" : "No"}</strong></div>
            </div>
          )}
          <div className="section-heading"><h2>Account Totals</h2></div>
          <div className="count-grid">
            {Object.entries(data.userCounts).map(([key, value]) => (
              <div className="count-card" key={key}><span>{key}</span><strong>{value}</strong></div>
            ))}
          </div>
          <div className="section-heading"><h2>Festival-wide Event Totals</h2></div>
          <div className="count-grid">
            {Object.entries(data.eventCounts).map(([key, value]) => (
              <div className="count-card" key={key}><span>{key}</span><strong>{value}</strong></div>
            ))}
          </div>
        </>
      ) : <EmptyState text="Admin dashboard is not available." />}
      <div className="admin-panels">
        <div className="form-panel">
          <div className="section-heading"><h2>Configure Festival</h2></div>
          <form onSubmit={configure}>
            <label>Title<input value={festival.title} onChange={(event) => setFestival({ ...festival, title: event.target.value })} required /></label>
            <label>First Date<input type="date" value={festival.firstDate} onChange={(event) => setFestival({ ...festival, firstDate: event.target.value })} required /></label>
            <label>Festival Clock<input type="datetime-local" value={festival.festivalClock} onChange={(event) => setFestival({ ...festival, festivalClock: event.target.value })} required /></label>
            <button className="button" type="submit" disabled={submitting}>{submitting ? "Saving..." : "Save"}</button>
          </form>
        </div>
        <div className="form-panel">
          <div className="section-heading"><h2>Advance Clock</h2></div>
          <form onSubmit={handleAdvanceClock}>
            <label>New Festival Time<input type="datetime-local" value={clock} onChange={(event) => setClock(event.target.value)} required /></label>
            <button className="button" type="submit" disabled={submitting}>{submitting ? "Advancing..." : "Advance Clock"}</button>
          </form>
        </div>
      </div>
    </section>
  );
}

function Users() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "organizer" });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load(query = search, selectedRole = role) {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("search", query.trim());
      if (selectedRole) params.set("role", selectedRole);
      const data = await api(`/api/users${params.toString() ? `?${params}` : ""}`);
      setUsers(data.users);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load("", "");
  }, []);

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function createUser(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      await api("/api/users/create", {
        method: "POST",
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role
        })
      });
      setForm({ name: "", email: "", password: "", role: "organizer" });
      setSuccess("Create User successful.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <div className="page-heading"><div><span className="eyebrow">Administration</span><h1>Users</h1></div></div>
      <Alert error={error} success={success} />
      <div className="filter-panel user-filter-panel">
        <label>Name or Email<input value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <label>
          Role
          <select value={role} onChange={(event) => { setRole(event.target.value); load(search, event.target.value); }}>
            <option value="">All Roles</option>
            <option value="participant">Participant</option>
            <option value="organizer">Organizer</option>
            <option value="judge">Judge</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        <button className="button secondary-button filter-clear" type="button" onClick={() => load(search, role)}>Search</button>
      </div>
      {loading ? <Loading /> : users.length === 0 ? <EmptyState text="No users match the selected filters." /> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
            <tbody>{users.map((item) => (
              <tr key={item._id}><td><strong>{item.name}</strong></td><td>{item.email}</td><td><span className="role-chip">{item.role}</span></td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <div className="form-panel">
        <div className="section-heading"><h2>Create User</h2></div>
        <form className="form-grid" onSubmit={createUser}>
          <label>Name<input name="name" value={form.name} onChange={change} required /></label>
          <label>Email<input name="email" type="email" value={form.email} onChange={change} required /></label>
          <label>Password<input name="password" type="password" minLength="6" value={form.password} onChange={change} required /></label>
          <label>Role<select name="role" value={form.role} onChange={change}><option value="organizer">Organizer</option><option value="judge">Judge</option></select></label>
          <button className="button form-submit" type="submit" disabled={submitting}>{submitting ? "Creating..." : "Create User"}</button>
        </form>
      </div>
    </section>
  );
}
