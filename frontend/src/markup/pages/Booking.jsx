import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import Header from "../components/Header/Header";
import Footer from "../components/Footer/Footer";
import { useAuth } from "../../auth/AuthContext.jsx";
import {
  createReservation,
  getPublicRooms,
} from "../../services/Public.service.js";

function Booking() {
  const { isAuthenticated, role } = useAuth();
  const [searchParams] = useSearchParams();
  const requestedRoomId = searchParams.get("roomId") || "";
  const [rooms, setRooms] = useState([]);
  const [roomId, setRoomId] = useState(requestedRoomId);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guestsCount, setGuestsCount] = useState("1");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selfCheckInQrDataUrl, setSelfCheckInQrDataUrl] = useState("");

  useEffect(() => {
    let active = true;
    getPublicRooms()
      .then((result) => {
        if (active) {
          setRooms(
            (result.rooms || []).filter(
              (room) =>
                room.room_status === "Available" ||
                room.room_status === "Occupied",
            ),
          );
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              "Room choices could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedRoom = rooms.find((room) => String(room.room_id) === roomId);
  const estimate = useMemo(() => {
    if (!selectedRoom || !checkIn || !checkOut) return 0;
    const nights = Math.ceil(
      (new Date(checkOut) - new Date(checkIn)) / 86400000,
    );
    return nights > 0 ? nights * Number(selectedRoom.price_per_night) : 0;
  }, [selectedRoom, checkIn, checkOut]);

  const redirectTarget = `/booking${requestedRoomId ? `?roomId=${encodeURIComponent(requestedRoomId)}` : ""}`;
  if (!isAuthenticated) {
    return (
      <Navigate
        to={`/login?redirect=${encodeURIComponent(redirectTarget)}&message=Sign%20in%20or%20create%20a%20guest%20account%20to%20book`}
        replace
      />
    );
  }
  if (role !== "guest") return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      const response = await createReservation({
        roomId: Number(roomId),
        checkIn,
        checkOut,
        guestsCount: Number(guestsCount),
        notes,
      });
      setSuccess(
        `${response.message} Booking reference: ${response.bookingCode}.`,
      );
      setSelfCheckInQrDataUrl(response.selfCheckInQrDataUrl || "");
      setRoomId("");
      setCheckIn("");
      setCheckOut("");
      setNotes("");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Reservation could not be submitted.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-xxl bg-white p-0">
      <Header />
      <main className="container-xxl py-5">
        <div className="container">
          <div className="text-center mb-5">
            <h6 className="section-title text-center text-primary text-uppercase">
              Room Booking
            </h6>
            <h1 className="mb-2">Reserve your stay</h1>
            <p className="text-muted">
              Choose a room and dates to confirm your reservation.
            </p>
          </div>
          <div className="row justify-content-center">
            <div className="col-lg-8 col-xl-7">
              <form
                className="bg-light p-4 p-md-5 rounded"
                onSubmit={handleSubmit}
              >
                {error && (
                  <div className="alert alert-danger" role="alert">
                    {error}
                  </div>
                )}
                {success && (
                  <div className="alert alert-success" role="status">
                    <p className="mb-2">{success}</p>
                    {selfCheckInQrDataUrl && (
                      <div className="d-flex align-items-center gap-3 flex-wrap">
                        <img
                          src={selfCheckInQrDataUrl}
                          width="128"
                          height="128"
                          alt="Booking self check-in QR code"
                        />
                        <span>
                          Scan this code on arrival to review your booking and
                          check in.
                        </span>
                      </div>
                    )}
                  </div>
                )}
                <div className="row g-3">
                  <div className="col-12">
                    <label className="form-label" htmlFor="bookingRoom">
                      Available room
                    </label>
                    <select
                      id="bookingRoom"
                      className="form-select"
                      value={roomId}
                      onChange={(event) => setRoomId(event.target.value)}
                      required
                      disabled={loading}
                    >
                      <option value="">
                        {loading ? "Loading rooms..." : "Select a room"}
                      </option>
                      {rooms.map((room) => (
                        <option key={room.room_id} value={room.room_id}>
                          {room.room_number} - {room.room_type} ($
                          {room.price_per_night}/night)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="bookingCheckIn">
                      Check-in
                    </label>
                    <input
                      id="bookingCheckIn"
                      className="form-control"
                      type="date"
                      value={checkIn}
                      min={new Date().toISOString().slice(0, 10)}
                      onChange={(event) => setCheckIn(event.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="bookingCheckOut">
                      Check-out
                    </label>
                    <input
                      id="bookingCheckOut"
                      className="form-control"
                      type="date"
                      value={checkOut}
                      min={checkIn || new Date().toISOString().slice(0, 10)}
                      onChange={(event) => setCheckOut(event.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label" htmlFor="bookingGuests">
                      Guests
                    </label>
                    <input
                      id="bookingGuests"
                      className="form-control"
                      type="number"
                      min="1"
                      max={selectedRoom?.max_guests || 10}
                      value={guestsCount}
                      onChange={(event) => setGuestsCount(event.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-8 d-flex align-items-end">
                    <p className="mb-2 text-muted">
                      Estimated total: <strong>${estimate.toFixed(2)}</strong>
                    </p>
                  </div>
                  <div className="col-12">
                    <label className="form-label" htmlFor="bookingNotes">
                      Special requests
                    </label>
                    <textarea
                      id="bookingNotes"
                      className="form-control"
                      rows="3"
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      maxLength={1000}
                    />
                  </div>
                  <div className="col-12 d-flex align-items-center justify-content-between">
                    <Link to="/" className="text-muted">
                      Back to hotel
                    </Link>
                    <button
                      className="btn btn-primary px-4 py-3"
                      type="submit"
                      disabled={submitting || loading || rooms.length === 0}
                    >
                      {submitting ? "Submitting..." : "Confirm Booking"}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default Booking;
