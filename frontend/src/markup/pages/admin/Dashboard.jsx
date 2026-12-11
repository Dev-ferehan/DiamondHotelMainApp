import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { Line } from "react-chartjs-2";
import {
  getGuest,
  updateBookingStatus,
} from "../../../services/Reservation.service.js";
import { getRoomTypeService } from "../../../services/RoomService.js";
import { getDashboardAnalytics } from "../../../services/Operations.service.js";
import { useAuth } from "../../../auth/AuthContext.jsx";
import {
  getPendingTestimonials,
  moderateTestimonial,
  createBookingCheckInLink,
} from "../../../services/Public.service.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
);

const dateKey = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
};

function Dashboard() {
  const { role } = useAuth();
  const isAdmin = role === "admin";
  const [guests, setGuests] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [analytics, setAnalytics] = useState({
    activeCheckIns: 0,
    checkOutsToday: 0,
    newBookingsLast7Days: 0,
    bookedValue: 0,
    bookingValuesLast7Days: [],
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyBookingId, setBusyBookingId] = useState(null);
  const [pendingTestimonials, setPendingTestimonials] = useState([]);
  const [busyTestimonialId, setBusyTestimonialId] = useState(null);
  const [checkInLinks, setCheckInLinks] = useState({});
  const [qrLoadingBookingId, setQrLoadingBookingId] = useState(null);

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      try {
        const [guestData, roomData, analyticsData, testimonialData] =
          await Promise.all([
            getGuest(),
            getRoomTypeService(),
            getDashboardAnalytics(),
            ...(isAdmin ? [getPendingTestimonials()] : []),
          ]);
        if (!active) return;
        setGuests(Array.isArray(guestData) ? guestData : []);
        setRooms(Array.isArray(roomData.rooms) ? roomData.rooms : []);
        setAnalytics(analyticsData);
        if (isAdmin)
          setPendingTestimonials(
            Array.isArray(testimonialData) ? testimonialData : [],
          );
      } catch (requestError) {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              "Dashboard data could not be loaded.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();
    const refreshTimer = window.setInterval(loadDashboard, 20000);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
    };
  }, [isAdmin]);

  const handleTestimonialModeration = async (testimonial, status) => {
    setError("");
    setBusyTestimonialId(testimonial.id);
    try {
      await moderateTestimonial(testimonial.id, status);
      setPendingTestimonials((previous) =>
        previous.filter((item) => item.id !== testimonial.id),
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Testimonial could not be moderated.",
      );
    } finally {
      setBusyTestimonialId(null);
    }
  };

  const handleBookingStatus = async (booking, bookingStatus) => {
    setError("");
    setBusyBookingId(booking.booking_id);
    try {
      await updateBookingStatus(booking.booking_id, bookingStatus);
      setGuests((previous) =>
        previous.map((guest) =>
          guest.booking_id === booking.booking_id ?
            { ...guest, booking_status: bookingStatus }
          : guest,
        ),
      );
      if (["Checked In", "Checked Out"].includes(bookingStatus)) {
        const roomStatus =
          bookingStatus === "Checked In" ? "Occupied" : "Available";
        setRooms((previous) =>
          previous.map((room) =>
            room.room_id === booking.room_id ?
              { ...room, room_status: roomStatus }
            : room,
          ),
        );
      }
      if (bookingStatus === "Checked In") {
        setAnalytics((previous) => ({
          ...previous,
          activeCheckIns: previous.activeCheckIns + 1,
        }));
      } else if (bookingStatus === "Checked Out") {
        setAnalytics((previous) => ({
          ...previous,
          activeCheckIns: Math.max(0, previous.activeCheckIns - 1),
          checkOutsToday: Math.max(
            0,
            previous.checkOutsToday -
              (dateKey(booking.check_out) === dateKey(new Date()) ? 1 : 0),
          ),
        }));
      }
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Booking status could not be updated.",
      );
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleCheckInQr = async (bookingId) => {
    setError("");
    setQrLoadingBookingId(bookingId);
    try {
      const result = await createBookingCheckInLink(bookingId);
      setCheckInLinks((previous) => ({
        ...previous,
        [bookingId]: result.selfCheckInQrDataUrl,
      }));
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Check-in QR could not be created.",
      );
    } finally {
      setQrLoadingBookingId(null);
    }
  };

  const today = new Date();
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - 6);
  weekStart.setHours(0, 0, 0, 0);
  const roomCounts = {
    occupied: rooms.filter(
      (room) => room.room_status?.toLowerCase() === "occupied",
    ).length,
    available: rooms.filter(
      (room) => room.room_status?.toLowerCase() === "available",
    ).length,
    maintenance: rooms.filter(
      (room) => room.room_status?.toLowerCase() === "maintenance",
    ).length,
  };
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(weekStart);
    day.setDate(weekStart.getDate() + index);
    return day;
  });
  const chartData = {
    labels: weekDays.map((day) =>
      day.toLocaleDateString(undefined, {
        weekday: "short",
        month: "numeric",
        day: "numeric",
      }),
    ),
    datasets: [
      {
        fill: true,
        label: "Booked value",
        data: weekDays.map((day) => {
          const dayValue = (analytics.bookingValuesLast7Days || []).find(
            (entry) => entry.date === dateKey(day),
          );
          return Number(dayValue?.value || 0);
        }),
        borderColor: "rgba(13, 110, 253, 1)",
        backgroundColor: "rgba(13, 110, 253, 0.15)",
        tension: 0.35,
      },
    ],
  };
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { callback: (value) => `$${Number(value).toLocaleString()}` },
      },
      x: { grid: { display: false } },
    },
  };
  const filteredGuests = guests.filter((guest) =>
    [
      guest.booking_code,
      guest.full_name,
      guest.room_number,
      guest.room_type_name,
    ].some((value) => value?.toLowerCase().includes(searchTerm.toLowerCase())),
  );
  const roomCount = rooms.length;
  const percent = (count) =>
    roomCount ? `${(count / roomCount) * 100}%` : "0%";

  const metrics = [
    {
      title: "New bookings",
      value: analytics.newBookingsLast7Days,
      hint: "Last 7 days",
      accent: true,
    },
    {
      title: "Active check-ins",
      value: analytics.activeCheckIns,
      hint: "Currently in-house",
    },
    { title: "Check-outs", value: analytics.checkOutsToday, hint: "Today" },
    ...(isAdmin ?
      [
        {
          title: "Booked value",
          value: `$${analytics.bookedValue.toFixed(2)}`,
          hint: "All recorded bookings",
        },
      ]
    : []),
  ];

  return (
    <div className="w-100 bg-light text-dark">
      <div className="flex-grow-1 d-flex flex-column min-vh-100 overflow-hidden">
        <main className="px-3 px-md-4 py-3 flex-grow-1 min-w-0">
          <div className="container-fluid px-0">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-stretch align-items-md-center mb-3 gap-3">
              <div>
                <h1 className="admin-page-title mb-1">Overview</h1>
                <p className="text-muted mb-0">Live booking and room summary</p>
              </div>
              <Link
                to="/reservation"
                className="btn btn-outline-primary align-self-start align-self-md-auto"
              >
                View reservations
              </Link>
            </div>

            {error && (
              <div className="alert alert-danger" role="alert">
                {error}
              </div>
            )}

            <div className="row g-3 mb-4">
              {metrics.map((metric) => (
                <div className="col-12 col-sm-6 col-xl-3" key={metric.title}>
                  <div
                    className={`card h-100 shadow-sm border-0 ${metric.accent ? "bg-warning text-white" : "bg-white text-dark"}`}
                  >
                    <div className="card-body">
                      <div className="fw-semibold">{metric.title}</div>
                      <h2 className="fw-bold  my-2">
                        {loading ? "..." : metric.value}
                      </h2>
                      <div
                        className={`small ${metric.accent ? "text-white-50" : "text-muted"}`}
                      >
                        {metric.hint}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="row g-3 mb-4">
              <div className={isAdmin ? "col-xl-4" : "col-12"}>
                <section className="card bg-white h-100 p-3 p-md-4 shadow-sm border-0">
                  <h2 className="admin-section-title mb-3">Room status</h2>
                  <div className="progress mb-4" style={{ height: 12 }}>
                    <div
                      className="progress-bar bg-primary"
                      style={{ width: percent(roomCounts.occupied) }}
                      title="Occupied"
                    />
                    <div
                      className="progress-bar bg-success"
                      style={{ width: percent(roomCounts.available) }}
                      title="Available"
                    />
                    <div
                      className="progress-bar bg-danger"
                      style={{ width: percent(roomCounts.maintenance) }}
                      title="Maintenance"
                    />
                  </div>
                  <dl className="row mb-0">
                    <dt className="col-8 text-muted">Occupied</dt>
                    <dd className="col-4 text-end">
                      {loading ? "..." : roomCounts.occupied}
                    </dd>
                    <dt className="col-8 text-muted">Active check-ins</dt>
                    <dd className="col-4 text-end">
                      {loading ? "..." : analytics.activeCheckIns}
                    </dd>
                    <dt className="col-8 text-muted">Available</dt>
                    <dd className="col-4 text-end">
                      {loading ? "..." : roomCounts.available}
                    </dd>
                    <dt className="col-8 text-muted">Maintenance</dt>
                    <dd className="col-4 text-end">
                      {loading ? "..." : roomCounts.maintenance}
                    </dd>
                  </dl>
                </section>
              </div>

              {isAdmin && (
                <div className="col-xl-8">
                  <section className="card bg-white h-100 shadow-sm border-0">
                    <div className="card-header bg-transparent admin-section-title border-0 pt-3 pb-0">
                      Booking value, last 7 days
                    </div>
                    <div
                      className="card-body"
                      style={{ minHeight: 260, position: "relative" }}
                    >
                      <Line data={chartData} options={chartOptions} />
                    </div>
                  </section>
                </div>
              )}
            </div>

            <section className="card shadow-sm border-0 mb-4">
              <div className="card-header bg-transparent py-3 border-0 d-flex flex-column flex-md-row justify-content-between align-items-stretch align-items-md-center gap-3">
                <h2 className="admin-section-title">Bookings</h2>
                <input
                  className="form-control form-control-sm"
                  style={{ width: "100%", maxWidth: 280 }}
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search bookings"
                  aria-label="Search bookings"
                />
              </div>
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 admin-table">
                  <thead className="table-light">
                    <tr>
                      <th className="ps-3">Booking ID</th>
                      <th>Guest</th>
                      <th>Room type</th>
                      <th>Room</th>
                      <th>Booked</th>
                      <th>Check-in / Check-out</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredGuests.map((guest) => (
                      <tr key={guest.booking_id || guest.booking_code}>
                        <td className="ps-3 fw-semibold">
                          {guest.booking_code}
                        </td>
                        <td>{guest.full_name}</td>
                        <td>{guest.room_type_name}</td>
                        <td>{guest.room_number}</td>
                        <td>{formatDateTime(guest.booking_created_at)}</td>
                        <td>
                          <div>{formatDateTime(guest.check_in)}</div>
                          <div>{formatDateTime(guest.check_out)}</div>
                        </td>
                        <td>
                          <span className="badge bg-secondary">
                            {guest.booking_status}
                          </span>
                        </td>
                     
                        <td className="text-nowrap">
                          {guest.booking_status === "Confirmed" && (
                            <button
                              type="button"
                              className="btn btn-sm btn-success"
                              disabled={busyBookingId === guest.booking_id}
                              onClick={() =>
                                handleBookingStatus(guest, "Checked In")
                              }
                            >
                              {busyBookingId === guest.booking_id ?
                                "Saving..."
                              : "Check-in"}
                            </button>
                          )}
                          {guest.booking_status === "Checked In" && (
                            <button
                              type="button"
                              className="btn btn-sm btn-warning"
                              disabled={busyBookingId === guest.booking_id}
                              onClick={() =>
                                handleBookingStatus(guest, "Checked Out")
                              }
                            >
                              {busyBookingId === guest.booking_id ?
                                "Saving..."
                              : "Check-out"}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {!loading && filteredGuests.length === 0 && (
                      <tr>
                        <td colSpan="9" className="text-center text-muted py-4">
                          No bookings found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
            {isAdmin && (
              <section className="card shadow-sm border-0 mb-4">
                <div className="card-header bg-transparent py-3 border-0 d-flex align-items-center justify-content-between">
                  <h2 className="admin-section-title mb-0">
                    Testimonials awaiting approval
                  </h2>
                  <span className="badge bg-warning text-dark">
                    {pendingTestimonials.length}
                  </span>
                </div>
                <div className="list-group list-group-flush">
                  {pendingTestimonials.map((testimonial) => (
                    <article
                      className="list-group-item px-3 px-md-4 py-3"
                      key={testimonial.id}
                    >
                      <div className="d-flex flex-column flex-md-row justify-content-between gap-3">
                        <div className="min-w-0">
                          <div className="d-flex align-items-center gap-2 mb-1">
                            <strong>{testimonial.guest_name}</strong>
                            <span
                              className="text-warning"
                              aria-label={`${testimonial.rating} out of 5 stars`}
                            >
                              {"★".repeat(Number(testimonial.rating))}
                              {"☆".repeat(5 - Number(testimonial.rating))}
                            </span>
                          </div>
                          <p className="mb-0 text-break">
                            {testimonial.comment}
                          </p>
                          <small className="text-muted">
                            {formatDateTime(testimonial.created_at)}
                          </small>
                        </div>
                        <div className="d-flex gap-2 align-items-start flex-shrink-0">
                          <button
                            type="button"
                            className="btn btn-sm btn-success"
                            disabled={busyTestimonialId === testimonial.id}
                            onClick={() =>
                              handleTestimonialModeration(
                                testimonial,
                                "approved",
                              )
                            }
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            disabled={busyTestimonialId === testimonial.id}
                            onClick={() =>
                              handleTestimonialModeration(
                                testimonial,
                                "rejected",
                              )
                            }
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                  {!loading && pendingTestimonials.length === 0 && (
                    <p className="text-muted text-center py-4 mb-0">
                      No feedback is waiting for approval.
                    </p>
                  )}
                </div>
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default Dashboard;
