import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Header from "../components/Header/Header.jsx";
import Footer from "../components/Footer/Footer.jsx";
import {
  confirmSelfCheckIn,
  getSelfCheckInBooking,
} from "../../services/Public.service.js";
import styles from "./selfCheckIn.module.css";

const formatStayDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString();
};

function SelfCheckIn() {
  const { token } = useParams();
  const [booking, setBooking] = useState(null);
  const [idPhoto, setIdPhoto] = useState(null);
  const [checkInResult, setCheckInResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getSelfCheckInBooking(token)
      .then((result) => {
        if (active) setBooking(result);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              "This check-in link is invalid or expired.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!idPhoto) {
      setError("Choose a clear photo of your ID or passport.");
      return;
    }
    if (idPhoto.size > 5 * 1024 * 1024) {
      setError("The photo must be 5 MB or smaller.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("idPhoto", idPhoto);
      setCheckInResult(await confirmSelfCheckIn(token, formData));
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Check-in could not be completed. Please ask the front desk for help.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-xxl bg-light p-0">
      <Header />
      <main className={styles.portalMain}>
        <section className={styles.portalPanel}>
          <p className={styles.eyebrow}>DIAMOND HOTEL · GUEST ARRIVAL</p>
          <h1>Self check-in</h1>
          {loading && <p className="text-muted">Loading your reservation...</p>}
          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}
          {checkInResult ?
            <div className="alert alert-success mb-0" role="status">
              <h2 className="h5">{checkInResult.message}</h2>
              <p className="mb-1">
                Your room number is <strong>{checkInResult.roomNumber}</strong>.
              </p>
              <p className="mb-0">{checkInResult.instructions}</p>
            </div>
          : booking ?
            <>
              <div className={styles.bookingDetails}>
                <div>
                  <span>Guest</span>
                  <strong>{booking.full_name}</strong>
                </div>
                <div>
                  <span>Booking reference</span>
                  <strong>{booking.booking_code}</strong>
                </div>
                <div>
                  <span>Room</span>
                  <strong>
                    {booking.room_type} · {booking.room_number}
                  </strong>
                </div>
                <div>
                  <span>Guests</span>
                  <strong>{booking.guests_count || 1}</strong>
                </div>
                <div>
                  <span>Arrival</span>
                  <strong>{formatStayDate(booking.check_in)}</strong>
                </div>
                <div>
                  <span>Departure</span>
                  <strong>{formatStayDate(booking.check_out)}</strong>
                </div>
              </div>
              <form onSubmit={handleSubmit}>
                <label
                  className="form-label fw-semibold"
                  htmlFor="selfCheckInIdPhoto"
                >
                  ID or passport photo
                </label>
                <input
                  id="selfCheckInIdPhoto"
                  className="form-control form-control-lg"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(event) =>
                    setIdPhoto(event.target.files?.[0] || null)
                  }
                  required
                />
                <div className="form-text mb-4">
                  JPG, PNG, or another image format, up to 5 MB.
                </div>
                <button
                  className="btn btn-primary btn-lg w-100"
                  type="submit"
                  disabled={submitting}
                >
                  {submitting ? "Confirming..." : "Confirm Check-in"}
                </button>
              </form>
            </>
          : null}
        </section>
      </main>
      <Footer />
    </div>
  );
}

export default SelfCheckIn;
