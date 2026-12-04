
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  Armchair,
  Ticket,
  LogOut,
  LayoutDashboard,
  Search,
  Bell,
  UserCircle,
  ChevronRight,
  Menu,
  X,
  Sparkles,
  MapPin,
  Clock,
  CheckCircle2,
  Users,
} from "lucide-react";
import api from "../services/api";

function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      navigate("/login");
      return;
    }

    const loadDashboard = async () => {
      try {
        const [userResponse, eventResponse] = await Promise.all([
          api.get("/auth/me"),
          api.get("/events"),
        ]);

        setUser(userResponse.data);
        setEvents(
          Array.isArray(eventResponse.data)
            ? eventResponse.data
            : []
        );

        localStorage.setItem(
          "user",
          JSON.stringify(userResponse.data)
        );
      } catch (err) {
        console.error("Dashboard loading error:", err);

        if (err.response?.status === 401) {
          localStorage.removeItem("access_token");
          localStorage.removeItem("user");
          navigate("/login");
        } else {
          setError("Unable to load dashboard. Please try again.");
        }
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const filteredEvents = events.filter((event) =>
    event.event_name?.toLowerCase().includes(search.toLowerCase())
  );

  const formatDate = (date) => {
    if (!date) return "Date not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date not available";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (date) => {
    if (!date) return "Time not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Time not available";
    }

    return parsedDate.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const initials = user?.name
    ? user.name.substring(0, 2).toUpperCase()
    : "US";

  if (loading) {
    return (
      <div className="sl-loading">
        <div className="sl-loader"></div>
        <p>Loading your SeatLock dashboard...</p>
      </div>
    );
  }

  return (
    <div className="sl-dashboard">

      {menuOpen && (
        <div
          className="sl-sidebar-overlay"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside className={`sl-sidebar ${menuOpen ? "sl-sidebar-open" : ""}`}>

        <div className="sl-brand">
          <div className="sl-brand-logo">
            <Armchair size={27} />
          </div>

          <div>
            <h2>SEAT<span>LOCK</span></h2>
            <p>SMART SEAT BOOKING</p>
          </div>

          <button
            className="sl-mobile-menu"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <p className="sl-menu-heading">MAIN MENU</p>

        <Link
          to="/dashboard"
          className="sl-menu-item active"
          onClick={() => setMenuOpen(false)}
        >
          <LayoutDashboard size={18} />
          Dashboard
        </Link>

        <a
          href="#events"
          className="sl-menu-item"
          onClick={() => setMenuOpen(false)}
        >
          <CalendarDays size={18} />
          Browse Events
        </a>

        <Link
          to="/bookings"
          className="sl-menu-item"
          onClick={() => setMenuOpen(false)}
        >
          <Ticket size={18} />
          My Bookings
        </Link>

        <div className="sl-sidebar-bottom">
          <div className="sl-user-profile">
            <div className="sl-avatar">{initials}</div>

            <div className="sl-user-info">
              <strong>{user?.name || "User"}</strong>
              <span>{user?.email || "Welcome to SeatLock"}</span>
            </div>
          </div>

          <button className="sl-logout" onClick={handleLogout}>
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="sl-main">

        {/* TOP BAR */}
        <header className="sl-topbar">

          <button
            className="sl-mobile-menu"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>

          <div className="sl-page-title">
            <div className="sl-topbar-label">
              <Sparkles size={13} />
              SEATLOCK
            </div>

            <h1>Dashboard</h1>
          </div>

          <div className="sl-topbar-actions">
            <button
              className="sl-icon-button"
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell size={18} />
            </button>

            <div className="sl-top-profile">
              <UserCircle size={22} />
              <span>{user?.name || "User"}</span>
            </div>
          </div>
        </header>

        <main className="sl-content">

          {/* WELCOME SECTION */}
          <section className="sl-welcome">
            <div>
              <p className="sl-eyebrow">
                <Sparkles size={13} />
                YOUR BOOKING SPACE
              </p>

              <h2>
                Welcome back, <span>{user?.name || "User"}!</span>
              </h2>

              <p>
                Discover events and reserve your favourite seats with SeatLock.
              </p>
            </div>

            <div className="sl-welcome-icon">
              <Armchair size={40} />
            </div>
          </section>

          {error && <div className="sl-error">{error}</div>}

          {/* STATISTICS */}
          <section className="sl-stats-grid">

            <div className="sl-stat-card">
              <div className="sl-stat-icon purple">
                <CalendarDays size={23} />
              </div>

              <div>
                <span>AVAILABLE EVENTS</span>
                <h3>{events.length}</h3>
              </div>
            </div>

            <a href="#events" className="sl-stat-card sl-stat-link">
              <div className="sl-stat-icon cyan">
                <Armchair size={23} />
              </div>

              <div>
                <span>SEAT SELECTION</span>
                <h3>Explore Seats</h3>
              </div>
            </a>

            <Link to="/bookings" className="sl-stat-card sl-stat-link">
              <div className="sl-stat-icon pink">
                <Ticket size={23} />
              </div>

              <div>
                <span>YOUR BOOKINGS</span>
                <h3>Manage Tickets</h3>
              </div>
            </Link>

          </section>

          {/* EVENTS SECTION */}
          <section id="events">

            <div className="sl-section-heading">
              <div>
                <p className="sl-eyebrow">DISCOVER WHAT'S NEXT</p>
                <h2>Browse Events</h2>
                <p>
                  Choose an event and book your preferred seat.
                </p>
              </div>

              <span className="sl-event-count">
                {events.length} EVENTS
              </span>
            </div>

            {/* SEARCH */}
            <div className="sl-filter-bar">
              <div className="sl-search-box">
                <Search size={18} />

                <input
                  type="text"
                  placeholder="Search events..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            {/* EVENT CARDS */}
            <div className="sl-event-grid">

              {filteredEvents.length === 0 ? (
                <div className="sl-empty-state">
                  <CalendarDays size={35} />
                  <h3>No Events Found</h3>
                  <p>Try searching with another event name.</p>
                </div>
              ) : (
                filteredEvents.map((event, index) => (
                  <div
                    className="sl-event-card"
                    key={event.event_id}
                  >

                    {/* EVENT COVER */}
                    <div
                      className={`sl-event-cover sl-cover-${(index % 3) + 1}`}
                    >
                      <div className="sl-cover-top">
                        <span className="sl-cover-tag">
                          SEATLOCK EVENT
                        </span>

                        <span className="sl-cover-number">
                          #{String(event.event_id).padStart(2, "0")}
                        </span>
                      </div>

                      <div className="sl-cover-art">
                        <div className="sl-cover-circle"></div>
                        <CalendarDays size={62} />
                      </div>

                      <div className="sl-cover-bottom">
                        EVENT EXPERIENCE
                      </div>
                    </div>

                    {/* EVENT DETAILS */}
                    <div className="sl-event-details">

                      <div className="sl-event-category">
                        <span className="sl-live-dot"></span>
                        EVENT DETAILS
                      </div>

                      <h3>{event.event_name}</h3>

                      <div className="sl-event-meta">

                        <span>
                          <CalendarDays size={15} />
                          {formatDate(event.event_date)}
                        </span>

                        <span>
                          <Clock size={15} />
                          {formatTime(event.event_date)}
                        </span>

                        <span>
                          <MapPin size={15} />
                          {event.venue || "Venue not available"}
                        </span>

                      </div>

                      {/* SEAT STATISTICS */}
                      <div className="sl-seat-stats">

                        <div className="sl-seat-stat">
                          <Users size={17} />
                          <div>
                            <small>TOTAL SEATS</small>
                            <strong>{event.total_seats ?? 0}</strong>
                          </div>
                        </div>

                        <div className="sl-seat-stat available">
                          <CheckCircle2 size={17} />
                          <div>
                            <small>AVAILABLE</small>
                            <strong>{event.available_seats ?? 0}</strong>
                          </div>
                        </div>

                        <div className="sl-seat-stat booked">
                          <Ticket size={17} />
                          <div>
                            <small>BOOKED</small>
                            <strong>{event.booked_seats ?? 0}</strong>
                          </div>
                        </div>

                      </div>

                      {/* AVAILABILITY BAR */}
                      <div className="sl-availability">
                        <div className="sl-availability-label">
                          <span>Seat Availability</span>
                          <strong>
                            {event.total_seats > 0
                              ? Math.round(
                                  (event.available_seats / event.total_seats) * 100
                                )
                              : 0}
                            %
                          </strong>
                        </div>

                        <div className="sl-progress-track">
                          <div
                            className="sl-progress-fill"
                            style={{
                              width: `${
                                event.total_seats > 0
                                  ? Math.min(
                                      100,
                                      Math.max(
                                        0,
                                        (event.available_seats / event.total_seats) * 100
                                      )
                                    )
                                  : 0
                              }%`,
                            }}
                          ></div>
                        </div>
                      </div>

                      {/* FOOTER */}
                      <div className="sl-event-footer">

                        <div>
                          <small>EVENT ID</small>
                          <strong>#{event.event_id}</strong>
                        </div>

                        <Link
                          to={`/events/${event.event_id}/seats`}
                          className="sl-book-button"
                        >
                          View Seats
                          <ChevronRight size={16} />
                        </Link>

                      </div>

                    </div>
                  </div>
                ))
              )}

            </div>
          </section>

          {/* FOOTER */}
          <footer className="sl-footer">
            <div className="sl-footer-brand">
              <Armchair size={17} />
              SEATLOCK
            </div>

            <span>
              Concurrency-Safe Event Seat Booking System
            </span>
          </footer>

        </main>
      </div>
    </div>
  );
}

export default Dashboard;
