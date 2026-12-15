import React, { useState, useEffect, useCallback } from "react";
import { createRoot } from "react-dom/client";

import {
  Search,
  Plus,
  ArrowRight,
  BookOpen,
  Calculator,
  Shirt,
  Plug,
  Package,
  Menu,
  X,
  Heart,
  ShieldCheck,
  Clock,
  Users,
  CheckCircle2,
  Star,
  AlertCircle,
  Send
} from "lucide-react";

import { api, post, patch } from "./api";
import "./style.css";

const categories = [
  "All",
  "Books",
  "Electronics",
  "Stationery",
  "Lab essentials",
  "Accessories",
  "Other"
];

const icons = {
  Books: BookOpen,
  Electronics: Plug,
  Stationery: Calculator,
  "Lab essentials": Shirt,
  Accessories: Package,
  Other: Package
};

const palettes = [
  "#dcece6",
  "#f7e6d4",
  "#e7e6f8",
  "#dceaf7",
  "#f4e4e7",
  "#e8f0d9"
];

const today = () => {
  const d = new Date();

  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0")
  ].join("-");
};

// Reusable components must stay outside App.

function FormField({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function IconTile({ category, large = false }) {
  const Icon = icons[category] || Package;

  const index = Math.max(
    0,
    categories.indexOf(category) - 1
  );

  return (
    <div
      className={"tile " + (large ? "large" : "")}
      style={{
        background: palettes[index % palettes.length]
      }}
    >
      <Icon
        size={large ? 85 : 55}
        strokeWidth={1.25}
      />
      <span className="tile-orb" />
    </div>
  );
}

function Empty({
  title = "Nothing here yet",
  description = "Try another filter or check back later."
}) {
  return (
    <div className="empty">
      <Package size={40} />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}

// LOGIN AND SIGNUP

function AuthForm({
  mode,
  busy,
  onSubmit,
  onSwitch
}) {
  const [form, setForm] = useState({
    name: "",
    campus: "",
    email: "",
    password: ""
  });

  const change = e => {
    const { name, value } = e.target;

    setForm(previous => ({
      ...previous,
      [name]: value
    }));
  };

  const submit = e => {
    e.preventDefault();
    onSubmit(mode, form);
  };

  return (
    <form onSubmit={submit}>
      <div className="modal-heading">
        <span className="mini-icon">
          <Users size={22} />
        </span>

        <h2>
          {mode === "login"
            ? "Welcome back"
            : "Join the sharing community"}
        </h2>

        <p>
          {mode === "login"
            ? "Sign in to keep sharing smarter."
            : "Create an account to borrow and lend on campus."}
        </p>
      </div>

      {mode === "register" && (
        <>
          <FormField label="Full name">
            <input
              name="name"
              value={form.name}
              onChange={change}
              required
              minLength={2}
              autoComplete="name"
              placeholder="Your full name"
            />
          </FormField>

          <FormField label="Campus">
            <input
              name="campus"
              value={form.campus}
              onChange={change}
              required
              placeholder="Your campus"
            />
          </FormField>
        </>
      )}

      <FormField label="Email address">
        <input
          name="email"
          type="email"
          value={form.email}
          onChange={change}
          required
          autoComplete="email"
          placeholder="you@university.edu"
        />
      </FormField>

      <FormField label="Password">
        <input
          name="password"
          type="password"
          value={form.password}
          onChange={change}
          required
          minLength={
            mode === "register" ? 8 : undefined
          }
          autoComplete={
            mode === "login"
              ? "current-password"
              : "new-password"
          }
          placeholder="Enter password"
        />
      </FormField>

      <button
        type="submit"
        disabled={busy}
        className="btn primary full"
      >
        {busy
          ? "Please wait..."
          : mode === "login"
          ? "Sign in"
          : "Create account"}

        <ArrowRight size={18} />
      </button>

      <p className="switch">
        {mode === "login"
          ? "Don't have an account? "
          : "Already a member? "}

        <button
          type="button"
          onClick={onSwitch}
        >
          {mode === "login"
            ? "Sign up"
            : "Sign in"}
        </button>
      </p>
    </form>
  );
}

// ADD ITEM

function ListForm({ busy, onSubmit }) {
  const [form, setForm] = useState({
    title: "",
    category: "Books",
    condition: "Good",
    description: "",
    image_url: ""
  });

  const change = e => {
    setForm(previous => ({
      ...previous,
      [e.target.name]: e.target.value
    }));
  };

  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        onSubmit(form);
      }}
    >
      <div className="modal-heading">
        <span className="mini-icon">
          <Plus />
        </span>

        <h2>List something to share</h2>
        <p>
          Give your item a great description.
        </p>
      </div>

      <FormField label="Item title">
        <input
          name="title"
          value={form.title}
          onChange={change}
          required
          minLength={3}
          placeholder="Scientific calculator"
        />
      </FormField>

      <div className="form-row">
        <FormField label="Category">
          <select
            name="category"
            value={form.category}
            onChange={change}
          >
            {categories.slice(1).map(c => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Condition">
          <select
            name="condition"
            value={form.condition}
            onChange={change}
          >
            {[
              "Like new",
              "Good",
              "Fair",
              "Well used"
            ].map(c => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <FormField label="Description">
        <textarea
          name="description"
          value={form.description}
          onChange={change}
          required
          minLength={10}
          rows={4}
          placeholder="Describe your item..."
        />
      </FormField>

      <FormField label="Image URL (optional)">
        <input
          name="image_url"
          type="url"
          value={form.image_url}
          onChange={change}
          placeholder="https://example.com/photo.jpg"
        />
      </FormField>

      <button
        type="submit"
        disabled={busy}
        className="btn primary full"
      >
        {busy ? "Saving..." : "Publish listing"}
        <ArrowRight size={18} />
      </button>
    </form>
  );
}

// ITEM CARD

function Card({ item, onOpen }) {
  return (
    <button
      type="button"
      className="item-card"
      onClick={() => onOpen(item)}
    >
      <div className="item-visual">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.title}
            onError={e => {
              e.currentTarget.style.display = "none";
            }}
          />
        ) : (
          <IconTile category={item.category} />
        )}

        <span
          className={
            "badge availability " +
            (item.available ? "" : "unavailable")
          }
        >
          {item.available
            ? "● Available"
            : "● Borrowed"}
        </span>
      </div>

      <div className="item-content">
        <span className="eyebrow">
          {item.category}
        </span>

        <h3>{item.title}</h3>

        <p className="muted truncate">
          {item.description}
        </p>

        <div className="card-bottom">
          <span className="owner">
            ◉ {item.owner}
          </span>

          <span className="view-link">
            View item
            <ArrowRight size={16} />
          </span>
        </div>
      </div>
    </button>
  );
}

// ITEM DETAILS AND BORROW REQUEST

function Detail({
  item,
  reviews,
  user,
  busy,
  onBorrow,
  onReport
}) {
  const [dates, setDates] = useState({
    start: today(),
    due: today()
  });

  if (!item) return null;

  return (
    <div>
      <div className="detail-visual">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.title}
          />
        ) : (
          <IconTile
            category={item.category}
            large
          />
        )}
      </div>

      <span className="eyebrow">
        {item.category} · {item.condition}
      </span>

      <h2 className="detail-title">
        {item.title}
      </h2>

      <p className="detail-description">
        {item.description}
      </p>

      <div className="detail-meta">
        <span>
          <Users size={16} />
          Shared by {item.owner}
        </span>

        <span>
          <CheckCircle2 size={16} />
          {item.available
            ? "Available now"
            : "Currently borrowed"}
        </span>
      </div>

      {item.owner_id !== user?.id &&
        item.available && (
          <form
            onSubmit={e => {
              e.preventDefault();
              onBorrow(item, dates);
            }}
          >
            <h3 className="section-mini">
              Request to borrow
            </h3>

            <div className="form-row">
              <FormField label="Start date">
                <input
                  type="date"
                  min={today()}
                  value={dates.start}
                  required
                  onChange={e => {
                    const start = e.target.value;

                    setDates(previous => ({
                      start,
                      due:
                        previous.due < start
                          ? start
                          : previous.due
                    }));
                  }}
                />
              </FormField>

              <FormField label="Return by">
                <input
                  type="date"
                  min={dates.start}
                  value={dates.due}
                  required
                  onChange={e =>
                    setDates(previous => ({
                      ...previous,
                      due: e.target.value
                    }))
                  }
                />
              </FormField>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="btn primary full"
            >
              Send borrow request
              <Send size={17} />
            </button>
          </form>
        )}

      {!item.available && (
        <p className="notice">
          This item is currently unavailable.
        </p>
      )}

      {user && item.owner_id !== user.id && (
        <button
          type="button"
          className="text-button"
          onClick={onReport}
        >
          Report an issue with this item
        </button>
      )}

      {reviews.length > 0 && (
        <div className="reviews">
          <h3>Community reviews</h3>

          {reviews.map(r => (
            <div
              key={r.id}
              className="review"
            >
              <b>
                {"★".repeat(r.rating)}
                {"☆".repeat(5 - r.rating)}
              </b>

              <p>{r.comment}</p>
              <small>{r.author}</small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// REPORT FORM

function ReportForm({
  item,
  busy,
  onSubmit
}) {
  const [form, setForm] = useState({
    reason: "Damaged item",
    details: ""
  });

  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        onSubmit(form);
      }}
    >
      <div className="modal-heading">
        <span className="mini-icon">
          <AlertCircle />
        </span>

        <h2>Report an issue</h2>

        <p>
          Report an issue with {item?.title}
        </p>
      </div>

      <FormField label="Reason">
        <select
          value={form.reason}
          onChange={e =>
            setForm(previous => ({
              ...previous,
              reason: e.target.value
            }))
          }
        >
          {[
            "Damaged item",
            "Missing item",
            "Misleading listing",
            "Inappropriate content",
            "Other"
          ].map(reason => (
            <option key={reason}>
              {reason}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="What happened?">
        <textarea
          required
          minLength={10}
          rows={5}
          value={form.details}
          onChange={e =>
            setForm(previous => ({
              ...previous,
              details: e.target.value
            }))
          }
        />
      </FormField>

      <button
        type="submit"
        disabled={busy}
        className="btn primary full"
      >
        Submit report
      </button>
    </form>
  );
}

// REVIEW FORM

function ReviewForm({
  borrow,
  busy,
  onSubmit
}) {
  const [form, setForm] = useState({
    rating: 5,
    comment: ""
  });

  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        onSubmit(form);
      }}
    >
      <div className="modal-heading">
        <span className="mini-icon">
          <Star />
        </span>

        <h2>Review your experience</h2>

        <p>
          Review {borrow?.item?.title}
        </p>
      </div>

      <FormField label="Rating">
        <select
          value={form.rating}
          onChange={e =>
            setForm(previous => ({
              ...previous,
              rating: Number(e.target.value)
            }))
          }
        >
          {[5, 4, 3, 2, 1].map(n => (
            <option
              key={n}
              value={n}
            >
              {"★".repeat(n)} ({n}/5)
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Your review">
        <textarea
          rows={4}
          value={form.comment}
          onChange={e =>
            setForm(previous => ({
              ...previous,
              comment: e.target.value
            }))
          }
        />
      </FormField>

      <button
        type="submit"
        disabled={busy}
        className="btn primary full"
      >
        Submit review
      </button>
    </form>
  );
}

// BORROW REQUEST ROW

function LoanRow({
  borrow,
  lender = false,
  onAction,
  onReview
}) {
  const status = borrow.status;

  const ItemIcon =
    icons[borrow.item?.category] || Package;

  return (
    <div className="loan-row">
      <div className="loan-icon">
        <ItemIcon size={24} />
      </div>

      <div className="loan-info">
        <strong>
          {borrow.item?.title}
        </strong>

        <small>
          {lender
            ? "Requested by " + borrow.borrower
            : "Lender: " + borrow.item?.owner}

          {" · Due " + borrow.due_date}
        </small>
      </div>

      <span className={"status " + status}>
        {status}
      </span>

      <div className="loan-actions">
        {lender && status === "pending" && (
          <>
            <button
              className="small-btn accept"
              onClick={() =>
                onAction(borrow.id, "approve")
              }
            >
              Approve
            </button>

            <button
              className="small-btn"
              onClick={() =>
                onAction(borrow.id, "reject")
              }
            >
              Decline
            </button>
          </>
        )}

        {!lender && status === "pending" && (
          <button
            className="small-btn"
            onClick={() =>
              onAction(borrow.id, "cancel")
            }
          >
            Cancel
          </button>
        )}

        {(status === "borrowed" ||
          status === "overdue") && (
          <button
            className="small-btn accept"
            onClick={() =>
              onAction(borrow.id, "return")
            }
          >
            Mark returned
          </button>
        )}

        {!lender && status === "returned" && (
          <button
            className="small-btn"
            onClick={() => onReview(borrow)}
          >
            Review
          </button>
        )}
      </div>
    </div>
  );
}

// MAIN APPLICATION

function App() {
  const [page, setPage] = useState("home");
  const [user, setUser] = useState(null);

  const [items, setItems] = useState([]);
  const [borrows, setBorrows] = useState([]);
  const [reports, setReports] = useState([]);

  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");

  const [onlyAvailable, setOnlyAvailable] =
    useState(false);

  const [selected, setSelected] = useState(null);

  const [itemReviews, setItemReviews] =
    useState([]);

  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");

  const [mobile, setMobile] = useState(false);
  const [busy, setBusy] = useState(false);

  const notify = useCallback(message => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => {
      setToast("");
    }, 4200);

    return () => clearTimeout(timer);
  }, [toast]);

  const load = useCallback(async () => {
    try {
      const data = await api("/items");

      setItems(
        Array.isArray(data)
          ? data
          : data.items || []
      );
    } catch {
      notify(
        "Could not load items. Check Flask backend."
      );
    }
  }, [notify]);

  const loadPrivate = useCallback(
    async currentUser => {
      if (!currentUser) return;

      try {
        const data = await api("/borrows");

        setBorrows(data.borrows || []);

        if (currentUser.role === "admin") {
          const result = await api(
            "/admin/reports"
          );

          setReports(result.reports || []);
        }
      } catch (error) {
        notify(error.message);
      }
    },
    [notify]
  );

  useEffect(() => {
    load();

    api("/auth/me")
      .then(data => {
        if (data.user) {
          setUser(data.user);
          loadPrivate(data.user);
        }
      })
      .catch(() => {});
  }, [load, loadPrivate]);

  const navigate = destination => {
    setPage(destination);
    setMobile(false);

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  const requireAuth = callback => {
    if (!user) {
      setModal("login");
      return;
    }

    callback();
  };

  const action = async (
    callback,
    successMessage
  ) => {
    if (busy) return;

    setBusy(true);

    try {
      await callback();

      setModal(null);
      notify(successMessage);

      await load();

      if (user) {
        await loadPrivate(user);
      }
    } catch (error) {
      notify(
        error.message ||
          "Something went wrong."
      );
    } finally {
      setBusy(false);
    }
  };

  // Authentication matches Flask /api/auth routes.

  const handleAuth = async (mode, form) => {
    if (busy) return;

    setBusy(true);

    try {
      const payload =
        mode === "login"
          ? {
              email: form.email.trim(),
              password: form.password
            }
          : {
              name: form.name.trim(),
              campus: form.campus.trim(),
              email: form.email.trim(),
              password: form.password
            };

      const data = await post(
        "/auth/" + mode,
        payload
      );

      if (!data.user) {
        throw new Error(
          "Server did not return user information."
        );
      }

      setUser(data.user);
      setModal(null);

      navigate("dashboard");

      notify(
        mode === "login"
          ? "Welcome back!"
          : "Account created successfully!"
      );

      await loadPrivate(data.user);
    } catch (error) {
      notify(
        error.message ||
          "Authentication failed."
      );
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    try {
      await post("/auth/logout", {});

      setUser(null);
      setBorrows([]);
      setReports([]);

      navigate("home");

      notify("Signed out successfully.");
    } catch (error) {
      notify(error.message);
    }
  };

  const openItem = item => {
    setSelected(item);
    setItemReviews([]);
    setModal("detail");

    api("/items/" + item.id)
      .then(data => {
        setItemReviews(data.reviews || []);
      })
      .catch(() => {});
  };

  const filtered = items.filter(item => {
    const categoryMatch =
      category === "All" ||
      item.category === category;

    const availableMatch =
      !onlyAvailable || item.available;

    const searchText =
      `${item.title || ""} ${item.description || ""}`
        .toLowerCase();

    return (
      categoryMatch &&
      availableMatch &&
      searchText.includes(
        query.toLowerCase()
      )
    );
  });

  const myItems = items.filter(
    item => item.owner_id === user?.id
  );

  const incoming = borrows.filter(
    borrow =>
      borrow.item?.owner_id === user?.id
  );

  const outgoing = borrows.filter(
    borrow =>
      borrow.borrower_id === user?.id
  );

  const itemCards = list => (
    <div className="items-grid">
      {list.map(item => (
        <Card
          key={item.id}
          item={item}
          onOpen={openItem}
        />
      ))}
    </div>
  );

  const borrowAction = (id, operation) => {
    action(
      () =>
        patch("/borrows/" + id, {
          action: operation
        }),
      "Request updated successfully!"
    );
  };

  return (
    <div className="app">

      {/* NAVIGATION */}

      <header className="header">
        <div className="container nav">

          <button
            className="brand"
            onClick={() => navigate("home")}
          >
            <span className="brand-mark">
              b<span>↗</span>
            </span>

            {" "}borrow<span>buddy</span>
            <span className="brand-dot">.</span>
          </button>

          <nav
            className={
              mobile
                ? "nav-links open"
                : "nav-links"
            }
          >
            <button
              className={
                page === "home" ? "active" : ""
              }
              onClick={() => navigate("home")}
            >
              Home
            </button>

            <button
              className={
                page === "explore" ? "active" : ""
              }
              onClick={() => navigate("explore")}
            >
              Explore items
            </button>

            <button
              className={
                page === "dashboard"
                  ? "active"
                  : ""
              }
              onClick={() =>
                requireAuth(() =>
                  navigate("dashboard")
                )
              }
            >
              My dashboard
            </button>

            {user?.role === "admin" && (
              <button
                onClick={() => navigate("admin")}
              >
                Admin
              </button>
            )}
          </nav>

          <div className="nav-actions">
            {user ? (
              <>
                <span className="hello">
                  Hi,{" "}
                  {user.name?.split(" ")[0] ||
                    "buddy"}!
                </span>

                <button
                  className="btn outline nav-login"
                  onClick={logout}
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <button
                  className="nav-signin"
                  onClick={() =>
                    setModal("login")
                  }
                >
                  Log in
                </button>

                <button
                  className="btn primary nav-join"
                  onClick={() =>
                    setModal("register")
                  }
                >
                  Get started
                  <ArrowRight size={16} />
                </button>
              </>
            )}

            <button
              className="mobile-toggle"
              onClick={() =>
                setMobile(!mobile)
              }
              aria-label="Toggle menu"
            >
              {mobile ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>

      {/* HOMEPAGE */}

      {page === "home" && (
        <>
          <section className="hero">
            <div className="container hero-grid">

              <div className="hero-copy">
                <span className="hero-pill">
                  <span className="pulse" />
                  YOUR CAMPUS, MORE CONNECTED
                </span>

                <h1>
                  Need it for a day?
                  <br />
                  <em>Borrow it</em> from
                  <br />
                  a buddy.
                </h1>

                <p>
                  From textbooks to tech, find
                  what you need from students
                  around you. Save money,
                  share more, and make campus
                  life easier.
                </p>

                <div className="hero-actions">
                  <button
                    className="btn primary big"
                    onClick={() =>
                      navigate("explore")
                    }
                  >
                    Explore items
                    <ArrowRight size={19} />
                  </button>

                  <button
                    className="btn light big"
                    onClick={() =>
                      requireAuth(() =>
                        setModal("list")
                      )
                    }
                  >
                    <Plus size={19} />
                    List an item
                  </button>
                </div>

                <div className="hero-trust">
                  <div className="avatars">
                    <span>A</span>
                    <span>M</span>
                    <span>S</span>
                    <span>+</span>
                  </div>

                  <span>
                    Made for students, by students
                    <br />
                    <b>Sharing starts here ✨</b>
                  </span>
                </div>
              </div>

              <div className="hero-art">
                <div className="hero-blob" />

                <div className="floating-card float-one">
                  <div className="floating-icon orange">
                    <Calculator />
                  </div>

                  <div>
                    <b>Scientific Calculator</b>
                    <small>Ready to borrow</small>
                  </div>

                  <span className="check">
                    ✓
                  </span>
                </div>

                <div className="main-illustration">
                  <div className="illustration-books">
                    <div className="book book-a" />
                    <div className="book book-b" />
                    <div className="book book-c" />
                  </div>

                  <div className="illustration-circle">
                    <BookOpen
                      size={132}
                      strokeWidth={1.2}
                    />
                  </div>

                  <div className="illustration-spark s1">
                    ✦
                  </div>

                  <div className="illustration-spark s2">
                    ✳
                  </div>
                </div>

                <div className="floating-card float-two">
                  <span className="float-heart">
                    <Heart
                      size={22}
                      fill="currentColor"
                    />
                  </span>

                  <div>
                    <b>Share more. Spend less.</b>
                    <small>
                      Good things go around ♡
                    </small>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="stats">
            <div className="container stats-grid">

              <div>
                <ShieldCheck />
                <span>
                  <b>Safe & simple</b>
                  <small>
                    Request with confidence
                  </small>
                </span>
              </div>

              <div>
                <Clock />
                <span>
                  <b>Flexible borrowing</b>
                  <small>
                    Choose your return date
                  </small>
                </span>
              </div>

              <div>
                <Users />
                <span>
                  <b>Campus community</b>
                  <small>
                    Connect with students
                  </small>
                </span>
              </div>
            </div>
          </section>

          <section className="section">
            <div className="container">

              <div className="section-heading">
                <div>
                  <span className="eyebrow accent">
                    DISCOVER & BORROW
                  </span>

                  <h2>
                    What are you looking for?
                  </h2>

                  <p>
                    Browse by category and find
                    your next helpful thing.
                  </p>
                </div>

                <button
                  className="subtle-link"
                  onClick={() =>
                    navigate("explore")
                  }
                >
                  View all items
                  <ArrowRight size={18} />
                </button>
              </div>

              <div className="category-grid">
                {categories
                  .slice(1)
                  .map((c, index) => {
                    const Icon = icons[c];

                    return (
                      <button
                        key={c}
                        className="category-card"
                        onClick={() => {
                          setCategory(c);
                          navigate("explore");
                        }}
                      >
                        <span
                          className={
                            "cat-icon cat-" + index
                          }
                        >
                          <Icon size={29} />
                        </span>

                        <b>{c}</b>
                        <ArrowRight size={17} />
                      </button>
                    );
                  })}
              </div>
            </div>
          </section>

          <section className="section featured">
            <div className="container">

              <div className="section-heading">
                <div>
                  <span className="eyebrow accent">
                    FRESHLY SHARED
                  </span>

                  <h2>
                    Recently listed items
                  </h2>

                  <p>
                    See what your campus
                    community is sharing.
                  </p>
                </div>

                <button
                  className="subtle-link"
                  onClick={() =>
                    navigate("explore")
                  }
                >
                  Explore all
                  <ArrowRight size={18} />
                </button>
              </div>

              {items.length ? (
                itemCards(items.slice(0, 4))
              ) : (
                <div className="empty-feature">
                  <Package size={38} />

                  <h3>
                    Be the first to share!
                  </h3>

                  <p>
                    Your campus marketplace
                    is waiting for its first
                    listing.
                  </p>

                  <button
                    className="btn primary"
                    onClick={() =>
                      requireAuth(() =>
                        setModal("list")
                      )
                    }
                  >
                    List an item
                    <Plus size={17} />
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className="cta">
            <div className="container cta-inner">
              <div>
                <span className="eyebrow">
                  THE GOOD STUFF IS BETTER SHARED
                </span>

                <h2>
                  Have something useful?
                  <br />
                  Make someone's day.
                </h2>

                <p>
                  That calculator sitting
                  in your drawer could save
                  someone else's exam day.
                </p>

                <button
                  className="btn white big"
                  onClick={() =>
                    requireAuth(() =>
                      setModal("list")
                    )
                  }
                >
                  Start sharing
                  <ArrowRight size={19} />
                </button>
              </div>

              <div className="cta-graphic">
                <span>✳</span>

                <Package
                  size={170}
                  strokeWidth={1}
                />

                <span>✦</span>
              </div>
            </div>
          </section>
        </>
      )}

      {/* EXPLORE */}

      {page === "explore" && (
        <main className="container page-space">

          <div className="page-heading">
            <span className="eyebrow accent">
              THE BORROWBUDDY MARKETPLACE
            </span>

            <h1>
              Find your next{" "}
              <em>borrow.</em>
            </h1>

            <p>
              Explore useful things shared
              by your campus community.
            </p>
          </div>

          <div className="explore-toolbar">

            <div className="search-box">
              <Search size={20} />

              <input
                aria-label="Search items"
                placeholder="Search calculators, books, chargers..."
                value={query}
                onChange={e =>
                  setQuery(e.target.value)
                }
              />

              {query && (
                <button
                  onClick={() =>
                    setQuery("")
                  }
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <label className="check-filter">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={e =>
                  setOnlyAvailable(
                    e.target.checked
                  )
                }
              />
              Available only
            </label>

            <button
              className="btn primary"
              onClick={() =>
                requireAuth(() =>
                  setModal("list")
                )
              }
            >
              <Plus size={18} />
              List an item
            </button>
          </div>

          <div className="chips">
            {categories.map(c => (
              <button
                key={c}
                className={
                  category === c
                    ? "chip selected"
                    : "chip"
                }
                onClick={() =>
                  setCategory(c)
                }
              >
                {c}
              </button>
            ))}
          </div>

          <div className="result-count">
            Showing {filtered.length}{" "}
            {filtered.length === 1
              ? "item"
              : "items"}
          </div>

          {filtered.length ? (
            <div className="items-grid explore-grid">
              {filtered.map(item => (
                <Card
                  key={item.id}
                  item={item}
                  onOpen={openItem}
                />
              ))}
            </div>
          ) : (
            <Empty
              title="No matching items"
              description="Try another search or category."
            />
          )}
        </main>
      )}

      {/* DASHBOARD */}

      {page === "dashboard" && user && (
        <main className="container page-space">

          <div className="page-heading">
            <span className="eyebrow accent">
              YOUR SPACE
            </span>

            <h1>
              Hey,{" "}
              {user.name?.split(" ")[0] ||
                "buddy"}{" "}
              👋
            </h1>

            <p>
              Here's what's happening
              with your borrowing and sharing.
            </p>
          </div>

          <div className="dashboard-stats">

            <div>
              <span className="dash-stat-icon mint">
                <Package />
              </span>

              <small>My listings</small>
              <b>{myItems.length}</b>
            </div>

            <div>
              <span className="dash-stat-icon peach">
                <Send />
              </span>

              <small>Borrow requests</small>
              <b>{outgoing.length}</b>
            </div>

            <div>
              <span className="dash-stat-icon lilac">
                <Clock />
              </span>

              <small>Incoming requests</small>

              <b>
                {incoming.filter(
                  b => b.status === "pending"
                ).length}
              </b>
            </div>
          </div>

          <div className="dash-section">
            <div className="section-heading compact">
              <h2>My borrowed items</h2>

              <button
                className="subtle-link"
                onClick={() =>
                  navigate("explore")
                }
              >
                Find items
                <ArrowRight size={17} />
              </button>
            </div>

            {outgoing.length ? (
              outgoing.map(b => (
                <LoanRow
                  key={b.id}
                  borrow={b}
                  onAction={borrowAction}
                  onReview={borrow => {
                    setSelected(borrow);
                    setModal("review");
                  }}
                />
              ))
            ) : (
              <Empty
                title="No borrowing activity"
                description="Find something you need in Explore items."
              />
            )}
          </div>

          <div className="dash-section">
            <div className="section-heading compact">
              <h2>Requests for my items</h2>
            </div>

            {incoming.length ? (
              incoming.map(b => (
                <LoanRow
                  key={b.id}
                  borrow={b}
                  lender
                  onAction={borrowAction}
                />
              ))
            ) : (
              <Empty
                title="No requests yet"
                description="Incoming requests will appear here."
              />
            )}
          </div>

          <div className="dash-section">
            <div className="section-heading compact">
              <h2>My listings</h2>

              <button
                className="btn primary"
                onClick={() =>
                  setModal("list")
                }
              >
                <Plus size={16} />
                Add item
              </button>
            </div>

            {myItems.length ? (
              itemCards(myItems)
            ) : (
              <Empty
                title="You haven't listed anything"
                description="Share something useful with another student."
              />
            )}
          </div>
        </main>
      )}

      {/* ADMIN DASHBOARD */}

      {page === "admin" &&
        user?.role === "admin" && (
          <main className="container page-space">

            <div className="page-heading">
              <span className="eyebrow accent">
                MODERATION
              </span>

              <h1>Admin dashboard</h1>

              <p>
                Review reported items and
                community issues.
              </p>
            </div>

            <div className="dash-section">
              <h2>Issue reports</h2>

              {reports.length ? (
                reports.map(r => (
                  <div
                    className="report-row"
                    key={r.id}
                  >
                    <div>
                      <b>
                        {r.reason} · {r.item}
                      </b>

                      <p>{r.details}</p>

                      <small>
                        Reported by {r.reporter}
                        {" · "}
                        {r.created_at?.slice(
                          0,
                          10
                        )}
                      </small>
                    </div>

                    <select
                      aria-label={
                        "Report " +
                        r.id +
                        " status"
                      }
                      value={r.status}
                      onChange={e =>
                        action(
                          () =>
                            patch(
                              "/admin/reports/" +
                                r.id,
                              {
                                status:
                                  e.target.value
                              }
                            ),
                          "Report updated"
                        )
                      }
                    >
                      <option value="open">
                        Open
                      </option>

                      <option value="reviewing">
                        Reviewing
                      </option>

                      <option value="resolved">
                        Resolved
                      </option>
                    </select>
                  </div>
                ))
              ) : (
                <Empty
                  title="No reports"
                  description="There are no reports to review."
                />
              )}
            </div>
          </main>
        )}

      {/* FOOTER */}

      <footer className="footer">
        <div className="container footer-inner">

          <div>
            <div className="footer-brand">
              borrow<span>buddy.</span>
            </div>

            <p>
              Good things are better shared.
              <br />
              Made for campus life.
            </p>
          </div>

          <div>
            <b>Explore</b>

            <button
              onClick={() =>
                navigate("explore")
              }
            >
              Browse items
            </button>

            <button
              onClick={() =>
                requireAuth(() =>
                  setModal("list")
                )
              }
            >
              List an item
            </button>
          </div>

          <div>
            <b>Account</b>

            <button
              onClick={() =>
                requireAuth(() =>
                  navigate("dashboard")
                )
              }
            >
              My dashboard
            </button>

            <button
              onClick={() =>
                setModal(
                  user
                    ? "list"
                    : "register"
                )
              }
            >
              {user
                ? "Share something"
                : "Join BorrowBuddy"}
            </button>
          </div>

          <div className="footer-end">
            © {new Date().getFullYear()} BorrowBuddy
            <br />
            Borrow · Lend · Belong
          </div>
        </div>
      </footer>

      {/* MODALS */}

      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={e => {
            if (
              e.target === e.currentTarget
            ) {
              setModal(null);
            }
          }}
        >
          <div
            className={
              "modal " +
              (modal === "detail"
                ? "detail-modal"
                : "")
            }
            role="dialog"
            aria-modal="true"
            aria-label={modal}
          >
            <button
              className="close"
              aria-label="Close dialog"
              onClick={() =>
                setModal(null)
              }
            >
              <X size={21} />
            </button>

            {(modal === "login" ||
              modal === "register") && (
              <AuthForm
                key={modal}
                mode={modal}
                busy={busy}
                onSubmit={handleAuth}
                onSwitch={() =>
                  setModal(
                    modal === "login"
                      ? "register"
                      : "login"
                  )
                }
              />
            )}

            {modal === "list" && (
              <ListForm
                busy={busy}
                onSubmit={form =>
                  action(
                    () =>
                      post(
                        "/items",
                        form
                      ),
                    "Your item is now listed!"
                  )
                }
              />
            )}

            {modal === "detail" && (
              <Detail
                key={selected?.id}
                item={selected}
                reviews={itemReviews}
                user={user}
                busy={busy}
                onBorrow={(item, dates) =>
                  requireAuth(() =>
                    action(
                      () =>
                        post(
                          "/borrows",
                          {
                            item_id: item.id,
                            start_date:
                              dates.start,
                            due_date:
                              dates.due
                          }
                        ),
                      "Request sent to the lender!"
                    )
                  )
                }
                onReport={() =>
                  setModal("report")
                }
              />
            )}

            {modal === "report" && (
              <ReportForm
                item={selected}
                busy={busy}
                onSubmit={form =>
                  action(
                    () =>
                      post(
                        "/reports",
                        {
                          item_id:
                            selected.id,
                          ...form
                        }
                      ),
                    "Report submitted for review"
                  )
                }
              />
            )}

            {modal === "review" && (
              <ReviewForm
                borrow={selected}
                busy={busy}
                onSubmit={form =>
                  action(
                    () =>
                      post(
                        "/reviews",
                        {
                          borrow_id:
                            selected.id,
                          ...form
                        }
                      ),
                    "Thanks for your feedback!"
                  )
                }
              />
            )}
          </div>
        </div>
      )}

      {/* NOTIFICATIONS */}

      {toast && (
        <div
          className="toast"
          role="status"
        >
          <CheckCircle2 size={18} />
          {toast}
        </div>
      )}
    </div>
  );
}

createRoot(
  document.getElementById("root")
).render(
  <App />
);