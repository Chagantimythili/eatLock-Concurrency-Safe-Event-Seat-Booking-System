
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Ticket,
  LogOut,
  ArrowLeft,
  RefreshCw,
  CalendarDays,
  UserCheck,
  XCircle,
  Armchair,
  CheckCircle,
} from "lucide-react";

import api from "../services/api";
import "./AdminDashboard.css";

function AdminDashboard() {
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAdminData = async () => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [statsResponse, usersResponse, bookingsResponse] =
        await Promise.all([
          api.get("/admin/dashboard/stats"),
          api.get("/admin/users"),
          api.get("/admin/bookings"),
        ]);

      setStats(statsResponse.data);
      setUsers(Array.isArray(usersResponse.data) ? usersResponse.data : []);
      setBookings(
        Array.isArray(bookingsResponse.data) ? bookingsResponse.data : []
      );
    } catch (err) {
      const status = err.response?.status;

      if (status === 401) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
        return;
      }

      if (status === 403) {
        setError("Admin access required. Please login with an admin account.");
      } else {
        setError(
          err.response?.data?.detail ||
            "Unable to load admin dashboard. Check backend connection."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user") || "null");

    if (user?.role?.toUpperCase() !== "ADMIN") {
      navigate("/dashboard", { replace: true });
      return;
    }

    loadAdminData();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  const formatDate = (dateValue) => {
    if (!dateValue) return "—";

    const date = new Date(dateValue);

    return Number.isNaN(date.getTime())
      ? "—"
      : date.toLocaleString("en-IN");
  };

  const statCards = [
    {
      title: "Total Users",
      value: stats?.total_users ?? 0,
      icon: <Users />,
      color: "blue",
    },
    {
      title: "Total Events",
      value: stats?.total_events ?? 0,
      icon: <CalendarDays />,
      color: "purple",
    },
    {
      title: "Total Bookings",
      value: stats?.total_bookings ?? 0,
      icon: <Ticket />,
      color: "orange",
    },
    {
      title: "Confirmed Bookings",
      value: stats?.confirmed_bookings ?? 0,
      icon: <CheckCircle />,
      color: "green",
    },
    {
      title: "Cancelled Bookings",
      value: stats?.cancelled_bookings ?? 0,
      icon: <XCircle />,
      color: "red",
    },
    {
      title: "Available Seats",
      value: stats?.available_seats ?? 0,
      icon: <Armchair />,
      color: "cyan",
    },
    {
      title: "Booked Seats",
      value: stats?.booked_seats ?? 0,
      icon: <UserCheck />,
      color: "pink",
    },
  ];

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-icon">
            <Ticket size={25} />
          </div>
          <div>
            <h2>SeatLock</h2>
            <span>Admin Panel</span>
          </div>
        </div>

        <div className="admin-menu">
          <p className="admin-menu-heading">MAIN MENU</p>

          <button
            className={`admin-menu-item ${
              activeTab === "overview" ? "active" : ""
            }`}
            onClick={() => setActiveTab("overview")}
          >
            <LayoutDashboard size={19} />
            Overview
          </button>

          <button
            className={`admin-menu-item ${
              activeTab === "users" ? "active" : ""
            }`}
            onClick={() => setActiveTab("users")}
          >
            <Users size={19} />
            Users
          </button>

          <button
            className={`admin-menu-item ${
              activeTab === "bookings" ? "active" : ""
            }`}
            onClick={() => setActiveTab("bookings")}
          >
            <Ticket size={19} />
            Bookings
          </button>
        </div>

        <div className="admin-sidebar-bottom">
          <Link to="/dashboard" className="admin-menu-item">
            <ArrowLeft size={19} />
            User Dashboard
          </Link>

          <button className="admin-menu-item logout-btn" onClick={handleLogout}>
            <LogOut size={19} />
            Logout
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <h1>
              {activeTab === "overview"
                ? "Admin Overview"
                : activeTab === "users"
                ? "Manage Users"
                : "Manage Bookings"}
            </h1>
            <p>Welcome to your SeatLock administration panel.</p>
          </div>

          <button
            className="admin-refresh-btn"
            onClick={loadAdminData}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </header>

        {error && <div className="admin-error">{error}</div>}

        {loading ? (
          <div className="admin-loading">Loading admin dashboard...</div>
        ) : (
          <>
            {activeTab === "overview" && (
              <>
                <section className="admin-welcome">
                  <div>
                    <span>ADMIN CONTROL CENTER</span>
                    <h2>Manage your SeatLock platform</h2>
                    <p>
                      Monitor users, events, bookings and seat availability
                      from one place.
                    </p>
                  </div>
                  <div className="admin-welcome-icon">
                    <LayoutDashboard size={65} />
                  </div>
                </section>

                <section className="admin-stats-grid">
                  {statCards.map((card) => (
                    <div
                      className={`admin-stat-card ${card.color}`}
                      key={card.title}
                    >
                      <div className="admin-stat-top">
                        <span>{card.title}</span>
                        <div className="admin-stat-icon">{card.icon}</div>
                      </div>
                      <h2>{card.value}</h2>
                    </div>
                  ))}
                </section>

                <section className="admin-table-section">
                  <div className="admin-section-header">
                    <div>
                      <h2>Recent Bookings</h2>
                      <p>Latest booking activity on SeatLock</p>
                    </div>

                    <button onClick={() => setActiveTab("bookings")}>
                      View All
                    </button>
                  </div>

                  <div className="admin-table-wrapper">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Booking ID</th>
                          <th>User</th>
                          <th>Event</th>
                          <th>Seat</th>
                          <th>Date</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bookings.length > 0 ? (
                          bookings.slice(0, 5).map((booking) => (
                            <tr key={booking.booking_id}>
                              <td>#{booking.booking_id}</td>
                              <td>{booking.user_name || "User"}</td>
                              <td>{booking.event_name || "—"}</td>
                              <td>{booking.seat_number || "—"}</td>
                              <td>{formatDate(booking.booking_time)}</td>
                              <td>
                                <span
                                  className={`admin-status ${(
                                    booking.status || ""
                                  ).toLowerCase()}`}
                                >
                                  {booking.status || "Unknown"}
                                </span>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="6" className="admin-empty">
                              No bookings available.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}

            {activeTab === "users" && (
              <section className="admin-table-section">
                <div className="admin-section-header">
                  <div>
                    <h2>Registered Users</h2>
                    <p>Total registered users: {users.length}</p>
                  </div>
                </div>

                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>User ID</th>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Registered Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.length > 0 ? (
                        users.map((user) => (
                          <tr key={user.user_id}>
                            <td>#{user.user_id}</td>
                            <td>{user.name || "—"}</td>
                            <td>{user.email || "—"}</td>
                            <td>
                              <span
                                className={`admin-status ${(
                                  user.role || "user"
                                ).toLowerCase()}`}
                              >
                                {user.role || "USER"}
                              </span>
                            </td>
                            <td>{formatDate(user.created_at)}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="5" className="admin-empty">
                            No users found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {activeTab === "bookings" && (
              <section className="admin-table-section">
                <div className="admin-section-header">
                  <div>
                    <h2>All Bookings</h2>
                    <p>Total bookings: {bookings.length}</p>
                  </div>
                </div>

                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Booking ID</th>
                        <th>User</th>
                        <th>Email</th>
                        <th>Event</th>
                        <th>Seat</th>
                        <th>Booking Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.length > 0 ? (
                        bookings.map((booking) => (
                          <tr key={booking.booking_id}>
                            <td>#{booking.booking_id}</td>
                            <td>{booking.user_name || "User"}</td>
                            <td>{booking.email || "—"}</td>
                            <td>{booking.event_name || "—"}</td>
                            <td>{booking.seat_number || "—"}</td>
                            <td>{formatDate(booking.booking_time)}</td>
                            <td>
                              <span
                                className={`admin-status ${(
                                  booking.status || ""
                                ).toLowerCase()}`}
                              >
                                {booking.status || "Unknown"}
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="7" className="admin-empty">
                            No bookings found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;
