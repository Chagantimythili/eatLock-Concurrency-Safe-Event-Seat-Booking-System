
import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import {
  Armchair,
  ArrowLeft,
  CheckCircle,
  Ticket,
  LayoutDashboard,
  LogOut,
  UserCircle,
} from "lucide-react";
import api from "../services/api";

function SeatSelection() {
  const { eventId } = useParams();
  const navigate = useNavigate();

  const [seats, setSeats] = useState([]);
  const [selectedSeat, setSelectedSeat] = useState(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!localStorage.getItem("access_token")) {
      navigate("/login");
      return;
    }

    loadSeats();
  }, [eventId, navigate]);

  const loadSeats = async () => {
    try {
      const response = await api.get(`/events/${eventId}/seats`);
      setSeats(response.data);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("access_token");
        navigate("/login");
      } else {
        setError("Unable to load seats. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSeatClick = (seat) => {
    if (seat.status !== "AVAILABLE" || booking) return;

    setSelectedSeat(
      selectedSeat?.seat_id === seat.seat_id ? null : seat
    );

    setMessage("");
    setError("");
  };

  const handleBooking = async () => {
    if (!selectedSeat) {
      setError("Please select an available seat first.");
      return;
    }

    setBooking(true);
    setMessage("");
    setError("");

    try {
      await api.post("/bookings", {
        seat_id: selectedSeat.seat_id,
      });

      setMessage("Seat booked successfully!");
      setSelectedSeat(null);

      await loadSeats();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Booking failed. Please try again."
      );

      await loadSeats();
    } finally {
      setBooking(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const availableCount = seats.filter(
    (seat) => seat.status === "AVAILABLE"
  ).length;

  const bookedCount = seats.filter(
    (seat) => seat.status === "BOOKED"
  ).length;

  if (loading) {
    return (
      <div className="sl-loading">
        <div className="sl-loader"></div>
        <p>Loading available seats...</p>
      </div>
    );
  }

  return (
    <div className="sl-dashboard">

      {/* SIDEBAR */}
      <aside className="sl-sidebar">
        <div className="sl-brand">
          <div className="sl-brand-logo">
            <Armchair size={27} />
          </div>

          <div>
            <h2>SEAT<span>LOCK</span></h2>
            <p>SMART SEAT BOOKING</p>
          </div>
        </div>

        <p className="sl-menu-heading">MAIN MENU</p>

        <Link to="/dashboard" className="sl-menu-item">
          <LayoutDashboard size={18} />
          Dashboard
        </Link>

        <Link to="/bookings" className="sl-menu-item">
          <Ticket size={18} />
          My Bookings
        </Link>

        <div className="sl-sidebar-bottom">
          <div className="sl-user-profile">
            <div className="sl-avatar">
              {user.name?.substring(0, 2).toUpperCase() || "US"}
            </div>

            <div className="sl-user-info">
              <strong>{user.name || "User"}</strong>
              <span>{user.email || "SeatLock User"}</span>
            </div>
          </div>

          <button className="sl-logout" onClick={handleLogout}>
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* MAIN AREA */}
      <div className="sl-main">

        <header className="sl-topbar">
          <div className="sl-page-title">
            <div className="sl-topbar-label">
              <Armchair size={13} />
              SEAT RESERVATION
            </div>

            <h1>Choose Your Seat</h1>
          </div>

          <div className="sl-top-profile">
            <UserCircle size={22} />
            <span>{user.name || "User"}</span>
          </div>
        </header>

        <main className="sl-content">

          <Link to="/dashboard" className="sl-back-link">
            <ArrowLeft size={16} />
            Back to Dashboard
          </Link>

          <section className="sl-welcome">
            <div>
              <p className="sl-eyebrow">EVENT SEAT BOOKING</p>
              <h2>Select Your Favourite Seat</h2>
              <p>
                Choose an available seat and confirm your reservation.
              </p>
            </div>

            <div className="sl-welcome-icon">
              <Ticket size={38} />
            </div>
          </section>

          {/* SEAT STATISTICS */}
          <div className="sl-stats-grid">
            <div className="sl-stat-card">
              <div className="sl-stat-icon cyan">
                <Armchair size={23} />
              </div>
              <div>
                <span>TOTAL SEATS</span>
                <h3>{seats.length}</h3>
              </div>
            </div>

            <div className="sl-stat-card">
              <div className="sl-stat-icon purple">
                <CheckCircle size={23} />
              </div>
              <div>
                <span>AVAILABLE SEATS</span>
                <h3>{availableCount}</h3>
              </div>
            </div>

            <div className="sl-stat-card">
              <div className="sl-stat-icon pink">
                <Ticket size={23} />
              </div>
              <div>
                <span>BOOKED SEATS</span>
                <h3>{bookedCount}</h3>
              </div>
            </div>
          </div>

          {/* SEAT SELECTION */}
          <section className="sl-seat-panel">

            <div className="sl-section-heading">
              <div>
                <p className="sl-eyebrow">EVENT ID: {eventId}</p>
                <h2>Seat Layout</h2>
                <p>Select a green seat to continue.</p>
              </div>
            </div>

            {/* LEGEND */}
            <div className="sl-seat-legend">
              <span>
                <i className="sl-seat-dot available-dot"></i>
                Available
              </span>

              <span>
                <i className="sl-seat-dot booked-dot"></i>
                Booked
              </span>

              <span>
                <i className="sl-seat-dot selected-dot"></i>
                Selected
              </span>
            </div>

            {/* SCREEN */}
            <div className="sl-screen">
              <span>STAGE / SCREEN</span>
            </div>

            {/* SEAT GRID */}
            <div className="sl-seat-grid">
              {seats.map((seat) => {
                const isSelected =
                  selectedSeat?.seat_id === seat.seat_id;

                const seatClass = isSelected
                  ? "selected"
                  : seat.status === "BOOKED"
                  ? "booked"
                  : "available";

                return (
                  <button
                    key={seat.seat_id}
                    className={`sl-seat ${seatClass}`}
                    onClick={() => handleSeatClick(seat)}
                    disabled={
                      seat.status !== "AVAILABLE" || booking
                    }
                    title={`${seat.seat_number} - ${seat.status}`}
                  >
                    <Armchair size={17} />
                    <span>{seat.seat_number}</span>
                  </button>
                );
              })}
            </div>

            {seats.length === 0 && (
              <div className="sl-empty-state">
                <Armchair size={35} />
                <h3>No Seats Found</h3>
                <p>There are no seats available for this event.</p>
              </div>
            )}

            {/* SELECTION DETAILS */}
            <div className="sl-selection-info">
              {selectedSeat ? (
                <>
                  <div>
                    <span>SELECTED SEAT</span>
                    <h3>{selectedSeat.seat_number}</h3>
                  </div>

                  <button
                    className="sl-confirm-button"
                    onClick={handleBooking}
                    disabled={booking}
                  >
                    {booking ? "Booking..." : "Confirm Booking"}
                    <CheckCircle size={17} />
                  </button>
                </>
              ) : (
                <p>Please select an available seat to continue.</p>
              )}
            </div>

            {message && (
              <div className="sl-success-message">
                <CheckCircle size={18} />
                {message}
              </div>
            )}

            {error && (
              <div className="sl-error">
                {error}
              </div>
            )}

          </section>

        </main>
      </div>
    </div>
  );
}

export default SeatSelection;
