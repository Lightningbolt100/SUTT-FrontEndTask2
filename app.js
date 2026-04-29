const { useState, useEffect, useRef, useCallback } = React;

/* ─────────────────────────────────────────────────────────────
   VALIDATION
───────────────────────────────────────────────────────────── */
const validate = (fields) => {
  const errs = {};

  // Title: letters, numbers, spaces — min 3 chars
  if (!fields.title || !/^[a-zA-Z0-9 ]{3,}$/.test(fields.title.trim()))
    errs.title = "Min 3 chars — letters, numbers and spaces only";

  // Description: min 10 chars
  if (!fields.description || fields.description.trim().length < 10)
    errs.description = "At least 10 characters required";

  // Category: alphabetic + spaces only
  if (!fields.category || !/^[a-zA-Z ]+$/.test(fields.category.trim()))
    errs.category = "Alphabetic characters and spaces only";

  // Email: BITS email pattern
  if (
    !fields.email ||
    !/^f\d{4}[0-9]{4}@(pilani|goa|hyd)\.bits-pilani\.ac\.in$/.test(
      fields.email.trim(),
    )
  )
    errs.email =
      "Must be a valid BITS email (e.g. f20230000@pilani.bits-pilani.ac.in)";

  // BITS ID regex:
  // Singliite: 2023A7PS0001H  → 4digits + 1letter + 1digit + 2letters + 4digits + 1letter
  // Dualiite:  2023B3A70001H  → 4digits + 1letter + 1digit + 1letter + 2digits + 4digits + 1letter
  if (
    !fields.bitsId ||
    !/^(20\d{2}[A-Z]\d[A-Z]{2}\d{4}[A-Z]|20\d{2}[A-Z]\d[A-Z]\d{2}\d{4}[A-Z])$/.test(
      fields.bitsId.trim().toUpperCase(),
    )
  )
    errs.bitsId =
      "Valid BITS ID required (e.g. 2023A7PS0001H or 2023B3A70001H)";

  // Date: not empty
  if (!fields.date) errs.date = "Date cannot be empty";

  return errs;
};

/* ─────────────────────────────────────────────────────────────
   TOAST HOOK
───────────────────────────────────────────────────────────── */
function useToast() {
  const [msgs, setMsgs] = useState([]);

  const push = useCallback((text, type = "ok") => {
    const id = Date.now();
    setMsgs((prev) => [...prev, { id, text, type }]);
    setTimeout(() => setMsgs((prev) => prev.filter((m) => m.id !== id)), 3000);
  }, []);

  return [msgs, push];
}

/* ─────────────────────────────────────────────────────────────
   TOAST COMPONENT
───────────────────────────────────────────────────────────── */
function Toast({ messages }) {
  return (
    <div className="toast-wrap">
      {messages.map((m) => (
        <div key={m.id} className={`toast ${m.type === "err" ? "err" : ""}`}>
          {m.text}
        </div>
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   ADD EVENT FORM
───────────────────────────────────────────────────────────── */
const EMPTY_FIELDS = {
  title: "",
  description: "",
  date: "",
  category: "",
  email: "",
  bitsId: "",
};

function EventForm({ onAdd, push }) {
  const [fields, setFields] = useState(EMPTY_FIELDS);
  const [errs, setErrs] = useState({});
  const [touched, setTouched] = useState({});
  const [suggestion, setSuggestion] = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiErr, setApiErr] = useState("");

  // Update a single field and re-validate if already touched
  const setField = (key, value) => {
    if (key === "bitsId") value = value.toUpperCase();
    const updated = { ...fields, [key]: value };
    setFields(updated);
    if (touched[key]) {
      const e = validate(updated);
      setErrs((prev) => ({ ...prev, [key]: e[key] }));
    }
  };

  // Mark field as touched and validate on blur
  const handleBlur = (key) => {
    setTouched((prev) => ({ ...prev, [key]: true }));
    const e = validate({ ...fields, [key]: fields[key] });
    setErrs((prev) => ({ ...prev, [key]: e[key] }));
  };

  // Fetch random activity from Bored API
  const fetchSuggestion = async () => {
    setLoading(true);
    setApiErr("");
    setSuggestion(null);
    try {
      const res = await fetch("https://bored-api.appbrewery.com/random");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setSuggestion(data);
    } catch (e) {
      setApiErr(
        "Could not fetch suggestion — check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  // Submit form
  const handleSubmit = () => {
    // Touch all fields so errors show
    const allTouched = Object.fromEntries(
      Object.keys(EMPTY_FIELDS).map((k) => [k, true]),
    );
    setTouched(allTouched);
    const e = validate(fields);
    setErrs(e);

    if (Object.keys(e).length > 0) {
      push("Fix the errors before submitting", "err");
      return;
    }

    onAdd({
      ...fields,
      id: Date.now(),
      activity: suggestion ? suggestion.activity : null,
    });

    // Reset form
    setFields(EMPTY_FIELDS);
    setErrs({});
    setTouched({});
    setSuggestion(null);
    push("Event added to timeline!");
  };

  return (
    <div>
      <p className="form-title">New Event</p>

      {/* Title */}
      <div className="field">
        <label>Title</label>
        <input
          type="text"
          value={fields.title}
          className={touched.title ? (errs.title ? "err" : "ok") : ""}
          onChange={(e) => setField("title", e.target.value)}
          onBlur={() => handleBlur("title")}
        />
        {touched.title && errs.title && <p className="err-msg">{errs.title}</p>}
      </div>

      {/* Description */}
      <div className="field">
        <label>Description</label>
        <textarea
          rows={3}
          value={fields.description}
          className={
            touched.description ? (errs.description ? "err" : "ok") : ""
          }
          onChange={(e) => setField("description", e.target.value)}
          onBlur={() => handleBlur("description")}
        />
        {touched.description && errs.description && (
          <p className="err-msg">{errs.description}</p>
        )}
      </div>

      {/* Date */}
      <div className="field">
        <label>Date</label>
        <input
          type="date"
          value={fields.date}
          className={touched.date ? (errs.date ? "err" : "ok") : ""}
          onChange={(e) => setField("date", e.target.value)}
          onBlur={() => handleBlur("date")}
        />
        {touched.date && errs.date && <p className="err-msg">{errs.date}</p>}
      </div>

      {/* Category */}
      <div className="field">
        <label>Category</label>
        <input
          type="text"
          value={fields.category}
          className={touched.category ? (errs.category ? "err" : "ok") : ""}
          onChange={(e) => setField("category", e.target.value)}
          onBlur={() => handleBlur("category")}
        />
        {touched.category && errs.category && (
          <p className="err-msg">{errs.category}</p>
        )}
      </div>

      {/* BITS Email */}
      <div className="field">
        <label>BITS Email</label>
        <input
          type="email"
          value={fields.email}
          className={touched.email ? (errs.email ? "err" : "ok") : ""}
          onChange={(e) => setField("email", e.target.value)}
          onBlur={() => handleBlur("email")}
        />
        {touched.email && errs.email && <p className="err-msg">{errs.email}</p>}
      </div>

      {/* BITS ID */}
      <div className="field">
        <label>BITS ID</label>
        <input
          type="text"
          value={fields.bitsId}
          className={touched.bitsId ? (errs.bitsId ? "err" : "ok") : ""}
          onChange={(e) => setField("bitsId", e.target.value)}
          onBlur={() => handleBlur("bitsId")}
        />
        {touched.bitsId && errs.bitsId && (
          <p className="err-msg">{errs.bitsId}</p>
        )}
      </div>

      {/* Bored API suggestion */}
      <div className="suggestion-wrap">
        <button
          className="btn-suggestion"
          onClick={fetchSuggestion}
          disabled={loading}
        >
          {loading ? "— fetching suggestion…" : "⚡ Get Activity Suggestion"}
        </button>

        {apiErr && <p className="suggestion-err">{apiErr}</p>}

        {suggestion && (
          <div className="suggestion-card">
            <p className="s-label">Suggested Activity</p>
            <p>{suggestion.activity}</p>
            {suggestion.type && (
              <p
                style={{
                  marginTop: 4,
                  fontSize: "0.68rem",
                  color: "var(--muted)",
                }}
              >
                Type: {suggestion.type} · Participants:{" "}
                {suggestion.participants}
              </p>
            )}
          </div>
        )}
      </div>

      <button className="btn-submit" onClick={handleSubmit}>
        Add to Timeline →
      </button>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   EVENT CARD  (with GSAP entry + delete animation)
───────────────────────────────────────────────────────────── */
function EventCard({ event, onDelete }) {
  const ref = useRef(null);

  // GSAP entry animation when card mounts
  useEffect(() => {
    if (ref.current) {
      gsap.from(ref.current, {
        opacity: 0,
        y: 30,
        duration: 0.45,
        ease: "power3.out",
      });
    }
  }, []);

  // GSAP exit animation — only remove from DOM after animation completes
  const handleDelete = () => {
    gsap.to(ref.current, {
      opacity: 0,
      x: -40,
      height: 0,
      marginBottom: 0,
      paddingTop: 0,
      paddingBottom: 0,
      duration: 0.38,
      ease: "power2.in",
      onComplete: () => onDelete(event.id),
    });
  };

  return (
    <div className="event-card" ref={ref}>
      <div className="card-header">
        <p className="card-title">{event.title}</p>
        <div className="card-actions">
          <button className="btn-icon del" onClick={handleDelete}>
            delete
          </button>
        </div>
      </div>

      <div className="card-meta">
        <span className="meta-tag date">{event.date}</span>
        <span className="meta-tag cat">{event.category}</span>
      </div>

      <p className="card-desc">{event.description}</p>
      <p className="card-email">✉ {event.email}</p>

      {event.activity && (
        <div className="card-activity">
          <p className="act-label">Suggested Activity</p>
          <p>{event.activity}</p>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   TIMELINE
───────────────────────────────────────────────────────────── */
function Timeline({ events, onDelete, filter }) {
  const filtered =
    filter === "All"
      ? events
      : events.filter((e) => e.category.toLowerCase() === filter.toLowerCase());

  // Sort events by date ascending
  const sorted = [...filtered].sort(
    (a, b) => new Date(a.date) - new Date(b.date),
  );

  if (sorted.length === 0) {
    return (
      <div className="timeline-empty">
        <span className="big-num">0</span>
        <p>
          {filter !== "All"
            ? `No events in "${filter}"`
            : "No events yet — add one on the left"}
        </p>
      </div>
    );
  }

  return (
    <div className="timeline">
      {sorted.map((ev) => (
        <EventCard key={ev.id} event={ev} onDelete={onDelete} />
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   ROOT APP
───────────────────────────────────────────────────────────── */
function App() {
  const [events, setEvents] = useState([]);
  const [filter, setFilter] = useState("All");
  const [toasts, pushToast] = useToast();
  const headerRef = useRef(null);

  // GSAP header entry on mount
  useEffect(() => {
    if (headerRef.current) {
      gsap.from(headerRef.current.children, {
        opacity: 0,
        y: -20,
        stagger: 0.1,
        duration: 0.6,
        ease: "power3.out",
      });
    }
  }, []);

  const addEvent = (ev) => {
    setEvents((prev) => [...prev, ev]);
    setFilter("All");
  };

  const deleteEvent = (id) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    pushToast("Event removed");
  };

  // Build category filter chips from existing events
  const categories = [
    "All",
    ...new Set(events.map((e) => e.category).filter(Boolean)),
  ];

  return (
    <>
      <header className="header" ref={headerRef}>
        <div className="header-left">
          <h1>
            Event <span>Timeline</span>
          </h1>
          <p className="header-sub">
            Students' Union Technical Team — Frontend Round 2
          </p>
        </div>
        <div className="event-count">
          <strong>{events.length}</strong>
          Events Logged
        </div>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <EventForm onAdd={addEvent} push={pushToast} />
        </aside>

        <main>
          {/* Show filter bar only once there are multiple categories */}
          {categories.length > 1 && (
            <div className="filter-bar">
              <span className="filter-label">Filter:</span>
              {categories.map((c) => (
                <button
                  key={c}
                  className={`filter-chip ${filter === c ? "active" : ""}`}
                  onClick={() => setFilter(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          )}

          <div className="timeline-area">
            <Timeline events={events} onDelete={deleteEvent} filter={filter} />
          </div>
        </main>
      </div>

      <Toast messages={toasts} />
    </>
  );
}

// Mount React app
ReactDOM.createRoot(document.getElementById("root")).render(<App />);
