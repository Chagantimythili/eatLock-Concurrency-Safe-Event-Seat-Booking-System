
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

function MyBookings() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(null);

  const loadBookings = async () => {
    try {
      const response = await api.get("/bookings/me");
      setBookings(response.data);
      setError("");
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user");
        navigate("/login");
      } else {
        setError("Unable to load booking history.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!localStorage.getItem("access_token")) {
      navigate("/login");
      return;
    }

    loadBookings();
  }, [navigate]);

  const cancelBooking = async (bookingId) => {
    if (!window.confirm("Are you sure you want to cancel this booking?")) {
      return;
    }

    try {
      setCancelling(bookingId);
      await api.put(`/bookings/${bookingId}/cancel`);
      await loadBookings();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Cancellation failed."
      );
    } finally {
      setCancelling(null);
    }
  };

  const confirmedCount = bookings.filter(
    (booking) => booking.status === "CONFIRMED"
  ).length;

  const cancelledCount = bookings.filter(
    (booking) => booking.status === "CANCELLED"
  ).length;

  if (loading) {
    return (
      <div className="my-bookings-page">
        <div className="bookings-loading">
          Loading your bookings...
        </div>
      </div>
    );
  }

  return (
    <div className="my-bookings-page">
      <div className="bookings-container">

        <div className="bookings-header">
          <div>
            <p className="bookings-eyebrow">YOUR ACTIVITY</p>
            <h1>My Bookings</h1>
            <p className="bookings-subtitle">
              Manage your reservations and track your events.
            </p>
          </div>

          <button
            className="bookings-back-btn"
            onClick={() => navigate("/dashboard")}
          >
            ← Dashboard
          </button>
        </div>

        <div className="booking-stats">
          <div className="booking-stat-card">
            <span>Total Bookings</span>
            <h2>{bookings.length}</h2>
          </div>

          <div className="booking-stat-card">
            <span>Confirmed</span>
            <h2 className="confirmed-number">
              {confirmedCount}
            </h2>
          </div>

          <div className="booking-stat-card">
            <span>Cancelled</span>
            <h2 className="cancelled-number">
              {cancelledCount}
            </h2>
          </div>
        </div>

        {error && (
          <div className="booking-error">
            {error}
          </div>
        )}

        {bookings.length === 0 ? (
          <div className="empty-bookings">
            <div className="empty-booking-icon">🎟️</div>
            <h2>No bookings yet</h2>
            <p>
              You haven't booked any seats yet.
              Explore events and reserve your favourite seat!
            </p>
            <button onClick={() => navigate("/dashboard")}>
              Explore Events
            </button>
          </div>
        ) : (
          <>
            <div className="booking-section-heading">
              <h2>Booking History</h2>
              <span>{bookings.length} reservations</span>
            </div>

            <div className="professional-booking-list">
              {bookings.map((booking) => (
                <div
                  className="professional-booking-card"
                  key={booking.booking_id}
                >
                  <div className="booking-card-top">
                    <div className="booking-card-title">
                      <div className="booking-ticket-icon">
                        🎫
                      </div>

                      <div>
                        <h3>
                          Booking #{booking.booking_id}
                        </h3>
                        <p>
                          Reserved on{" "}
                          {new Date(
                            booking.booking_time
                          ).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`booking-status ${
                        booking.status === "CONFIRMED"
                          ? "status-confirmed"
                          : "status-cancelled"
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <div className="booking-card-details">
                    <div>
                      <span>SEAT ID</span>
                      <strong>{booking.seat_id}</strong>
                    </div>

                    <div>
                      <span>BOOKING ID</span>
                      <strong>#{booking.booking_id}</strong>
                    </div>

                    <div>
                      <span>STATUS</span>
                      <strong>{booking.status}</strong>
                    </div>
                  </div>

                  {booking.status === "CONFIRMED" && (
                    <div className="booking-card-actions">
                      <button
                        className="professional-cancel-btn"
                        disabled={cancelling !== null}
                        onClick={() =>
                          cancelBooking(booking.booking_id)
                        }
                      >
                        {cancelling === booking.booking_id
                          ? "Cancelling..."
                          : "Cancel Booking"}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

      </div>
    </div>
  );
}

export default MyBookings;
