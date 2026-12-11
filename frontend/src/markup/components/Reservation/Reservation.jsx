import React, { useEffect, useState } from "react";
import styles from "./reservation.module.css";
import { Link } from "react-router-dom";
import {
  getGuest,
  updateBooking,
  cancelBooking,
} from "../../../services/Reservation.service.js";
import profileImage from '../../../assets/img/reservationProfile.avif'
import { formatDate } from "../../../utils/date.js";
import { useAuth } from "../../../auth/AuthContext.jsx";
// import "../../../assets/css/admin/styles.css";
function Reservation() {
  const { role } = useAuth();
  const isAdmin = role === "admin";
  const [selectedGuestId, setSelectedGuestId] = useState(null);
  const [guests, setGuests] = useState([]);
  const [currentGuest, setCurrentGuest] = useState({});
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const [toastMessage, setToastMessage] = useState("");
  const [previewImage, setPreviewImage] = useState(null);
  const [editData, setEditData] = useState({});
  useEffect(() => {
    const fetchGuest = async () => {
      try {
        const response = await getGuest();

        const data = Array.isArray(response) ? response : [response];
        // console.log("frontend guist data",data)

        setGuests(data);
        if (data.length > 0) {
          setCurrentGuest(data[0]);
        }
      } catch (err) {
        console.error("Error fetching guest:", err);
        setError(
          err.response?.data?.message || "Failed to fetch guest details.",
        );
      } finally {
        setIsLoading(false);
      }
    };
    fetchGuest();
  }, []);

  const toDateTimeLocal = (value) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const localDate = new Date(
      date.getTime() - date.getTimezoneOffset() * 60000,
    );
    return localDate.toISOString().slice(0, 16);
  };

  const beginEdit = () => {
    setActionMessage("");
    setEditData({
      bookingStatus: currentGuest.booking_status || "Confirmed",
      checkIn: toDateTimeLocal(currentGuest.check_in),
      checkOut: toDateTimeLocal(currentGuest.check_out),
      guestsCount: currentGuest.guests_count || 1,
      notes: currentGuest.notes || "",
      totalAmount: currentGuest.total_amount || "",
      paymentStatus: currentGuest.payment_status || "Pending",
      paymentMethod: currentGuest.payment_method || "Card",
    });
    setIsEditing(true);
  };

  const handleSaveBooking = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setActionMessage("");
    try {
      await updateBooking(currentGuest.booking_id, editData);
      const updatedGuest = {
        ...currentGuest,
        booking_status: editData.bookingStatus,
        check_in: editData.checkIn,
        check_out: editData.checkOut,
        guests_count: editData.guestsCount,
        notes: editData.notes,
        total_amount: editData.totalAmount,
        payment_status: editData.paymentStatus,
        payment_method: editData.paymentMethod,
      };
      setCurrentGuest(updatedGuest);
      setGuests((previous) =>
        previous.map((guest) =>
          guest.booking_id === updatedGuest.booking_id ? updatedGuest : guest,
        ),
      );
      setIsEditing(false);
      setToastMessage("Booking updated successfully.");
    } catch (requestError) {
      setActionMessage(
        requestError.response?.data?.message || "Booking could not be updated.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!currentGuest.booking_id) return;
    const confirmed = window.confirm(
      `Cancel booking ${currentGuest.booking_code || ""}? The assigned room will be released.`,
    );
    if (!confirmed) return;
    setIsSaving(true);
    setActionMessage("");
    try {
      const response = await cancelBooking(
        currentGuest.booking_id,
        "Cancelled from guest profile",
      );
      const updatedGuest = {
        ...currentGuest,
        booking_status: "Cancelled",
        cancellation_reason: "Cancelled from guest profile",
        cancelled_at: response.cancelledAt,
      };
      setCurrentGuest(updatedGuest);
      setGuests((previous) =>
        previous.map((guest) =>
          guest.booking_id === updatedGuest.booking_id ? updatedGuest : guest,
        ),
      );
      setToastMessage(response.message || "Booking cancelled successfully.");
    } catch (requestError) {
      setActionMessage(
        requestError.response?.data?.message ||
          "Booking could not be cancelled.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const filteredGuests = guests.filter((guest) =>
    [
      guest.full_name,
      guest.booking_code,
      guest.booking_status,
      guest.room_number,
    ].some((value) => value?.toLowerCase().includes(searchTerm.toLowerCase())),
  );

  return (
    <>
      <div className={styles.mainContent}>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div>
            <small className="text-muted">
              Reservation / <span className="text-dark">Guest Profile</span>
            </small>
            <h1 className="admin-page-title">
              <i className="bi bi-arrow-left cursor-pointer me-2"></i> Guest
              Profile
            </h1>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        <div className="row g-3">
          <div className="col-md-4">
            <div className={styles.cardCustom}>
              <div className="d-flex justify-content-between align-items-start mb-3">
                <h2 className="admin-section-title">Profile</h2>
                <i className="bi bi-three-dots text-muted"></i>
              </div>

              <div className="d-flex align-items-center gap-3 mb-3">
                <img
                  src={profileImage}
                  className="rounded-circle"
                  width="54"
                  height="54"
                  alt="Guest"
                />
                <div>
                  <h5 className="fw-bold mb-0">{currentGuest?.full_name}</h5>
                  <small className="text-muted">
                    {currentGuest?.phone_number}
                  </small>
                </div>
              </div>

              <div className="mb-3">
                <div
                  className="d-flex align-items-center gap-2 text-muted mb-1"
                  style={{ fontSize: "0.85rem" }}
                >
                  <i className="bi bi-telephone"></i>{" "}
                  {currentGuest?.phone_number || "No phone number"}
                </div>
                <div
                  className="d-flex align-items-center gap-2 text-muted"
                  style={{ fontSize: "0.85rem" }}
                >
                  <i className="bi bi-envelope"></i>
                  {currentGuest?.email}
                </div>
              </div>

              <hr className="my-3" style={{ color: "#eee" }} />

              <h2 className="admin-section-title mb-2">Personal Information</h2>
              <div className="row g-2 mb-3">
                <div className="col-6">
                  <div className={styles.textLabel}>Booking status</div>
                  <div className={styles.textVal}>
                    {currentGuest?.booking_status || "-"}
                  </div>
                </div>
                <div className="col-6">
                  <div className={styles.textLabel}>Gender</div>
                  <div className={styles.textVal}>{currentGuest?.gender}</div>
                </div>
                <div className="col-6">
                  <div className={styles.textLabel}>Nationality</div>
                  <div className={styles.textVal}>
                    {currentGuest?.nationality}
                  </div>
                </div>
                <div className="col-6">
                  <div className={styles.textLabel}>
                    {currentGuest?.id_type}
                  </div>
                  <div className={styles.textVal}>
                    {currentGuest?.id_number}
                  </div>
                </div>
              </div>

              <hr className="my-3" style={{ color: "#eee" }} />

              <h2 className="admin-section-title mb-2">Guest ID</h2>
              <div className="row row-cols-1 row-cols-sm-2 g-2">
                {[
                  ["Front", currentGuest?.id_card_front],
                  ["Back", currentGuest?.id_card_back],
                ].map(([side, imageUrl]) => (
                  <div className="col" key={side}>
                    {imageUrl ?
                      <button
                        type="button"
                        className={styles.idImageButton}
                        onClick={() => setPreviewImage({ side, imageUrl })}
                        aria-label={`Preview ${side} ID`}
                      >
                        <img
                          src={imageUrl}
                          className={styles.guestID}
                          alt={`${side} of guest ID`}
                        />
                      </button>
                    : <div className={styles.idPlaceholder}>No {side} ID</div>}
                  </div>
                ))}
              </div>

              {/* <div className="row g-2">
                <div className="col-6">
                  <div className={styles.textLabel}>Membership Status</div>
                  <div>
                    <span className={styles.badgeCustom}>Platinum Member</span>
                  </div>
                </div>
                <div className="col-6">
                  <div className={styles.textLabel}>Tier Level</div>
                  <div className={styles.textVal}>
                    <i className="bi bi-award text-warning"></i> Elite
                  </div>
                </div>
                <div className="col-12 mt-2">
                  <div className={styles.textLabel}>Points Balance</div>
                  <div className={styles.textVal}>15,000 points</div>
                </div>
              </div> */}
            </div>
          </div>

          <div className="col-md-8">
            <div className={styles.cardCustom}>
              <div className="d-flex justify-content-between align-items-start mb-2">
                <div>
                  <h2 className="admin-section-title mb-1">Booking Info</h2>
                  <span className={styles.badgeStatus}>
                    <i className="bi bi-check-circle-fill me-1"></i> Booking{" "}
                    {currentGuest?.status}
                  </span>
                </div>
                <i className="bi bi-three-dots text-muted"></i>
              </div>

              <h3 className="fs-5 fw-semibold mb-1">
                Booking ID: {currentGuest?.booking_code}
              </h3>
              <small className="text-muted d-block mb-3">
                {formatDate(
                  currentGuest?.booking_created_at || currentGuest?.created_at,
                  true,
                )}
              </small>

              <div className="row g-3 mb-3">
                <div className="col-6 col-xl-3">
                  <div className={styles.textLabel}>Room Type</div>
                  <div className={styles.textVal}>
                    {currentGuest?.room_type_name}
                  </div>
                </div>
                <div className="col-6 col-xl-3">
                  <div className={styles.textLabel}>Room Number</div>
                  <div className={styles.textVal}>
                    {currentGuest?.room_number}
                  </div>
                </div>
                <div className="col-6 col-xl-3">
                  <div className={styles.textLabel}>Price</div>
                  <div className={styles.textVal}>
                    ${currentGuest?.total_amount}{" "}
                    <span className="fw-normal text-muted">/night</span>
                  </div>
                </div>
                <div className="col-6 col-xl-3">
                  <div className={styles.textLabel}></div>
                  <div className={styles.textVal}>
                    {currentGuest?.guests_count} Adults
                  </div>
                </div>
                <div className="col-6 col-xl-3">
                  <div className={styles.textLabel}>Check In</div>
                  <div className={styles.textVal}>
                    {formatDate(currentGuest?.check_in, true)}
                  </div>
                </div>
                <div className="col-6 col-xl-3">
                  <div className={styles.textLabel}>Check Out</div>
                  <div className={styles.textVal}>
                    {formatDate(currentGuest?.check_out, true)}
                  </div>
                </div>
                <div className="col-6 col-xl-3">
                  <div className={styles.textLabel}>Duration</div>
                  <div className={styles.textVal}>
                    {currentGuest?.check_in && currentGuest?.check_out ?
                      Math.max(
                        0,
                        Math.ceil(
                          (new Date(currentGuest.check_out) -
                            new Date(currentGuest.check_in)) /
                            86400000,
                        ),
                      )
                    : "-"}{" "}
                    nights
                  </div>
                </div>
              </div>

              <div className="p-2 bg-light rounded mb-3">
                <div className={styles.textLabel}>Notes</div>
                <div style={{ fontSize: "0.8rem" }} className="text-dark">
                  {currentGuest?.notes}
                </div>
              </div>

              <div className="row g-3">
                <div className="col-md-6">
                  <div className="border rounded p-2">
                    <div className="d-flex justify-content-between mb-2">
                      <span className="fw-bold" style={{ fontSize: "0.85rem" }}>
                        Room Info
                      </span>
                      <Link
                        to="/room"
                        className="text-muted"
                        style={{ fontSize: "0.75rem" }}
                      >
                        View Detail
                      </Link>
                    </div>
                    <img
                      src={currentGuest?.room_image}
                      className={styles.roomImg}
                      alt="Room"
                    />
                    <div
                      className="d-flex gap-2 text-muted mt-2"
                      style={{ fontSize: "0.75rem" }}
                    >
                      <span>
                        <i className="bi bi-aspect-ratio me-1"></i>{" "}
                        {currentGuest?.size_m2} m²
                      </span>
                      <span>
                        <i className="bi bi-border-outer me-1"></i>{" "}
                        {currentGuest?.bed_type} Bed
                      </span>
                      <span>
                        <i className="bi bi-people me-1"></i>{" "}
                        {currentGuest?.max_guests} guests
                      </span>
                    </div>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="border rounded p-2">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fw-bold" style={{ fontSize: "0.85rem" }}>
                        Price Summary
                      </span>
                      <span
                        className="badge bg-success"
                        style={{ fontSize: "0.65rem" }}
                      >
                        {currentGuest?.payment_status}
                      </span>
                    </div>
                    <div
                      className="d-flex justify-content-between text-muted mb-1"
                      style={{ fontSize: "0.8rem" }}
                    >
                      <span>Room and offer</span>
                      <span>${currentGuest?.price_per_night}</span>
                    </div>
                    <hr className="my-1" />
                    <div
                      className="d-flex justify-content-between fw-bold text-dark"
                      style={{ fontSize: "0.9rem" }}
                    >
                      <span>Total Price</span>
                      <span>{currentGuest?.total_amount}</span>
                    </div>
                  </div>

                  <div className="d-flex gap-2 justify-content-end mt-3">
                    {isAdmin && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary px-3"
                        onClick={beginEdit}
                        disabled={
                          isSaving ||
                          currentGuest.booking_status === "Cancelled"
                        }
                      >
                        Edit
                      </button>
                    )}
                    {isAdmin && (
                      <button
                        type="button"
                        className="btn btn-sm btn-danger px-3"
                        onClick={handleCancelBooking}
                        disabled={
                          isSaving ||
                          currentGuest.booking_status === "Cancelled"
                        }
                      >
                        {isSaving ? "Saving..." : "Cancel Booking"}
                      </button>
                    )}
                  </div>
                  {actionMessage && (
                    <div className="small mt-2 text-danger" role="alert">
                      {actionMessage}
                    </div>
                  )}
                </div>
              </div>
              {isEditing && (
                <form
                  className="border-top mt-3 pt-3"
                  onSubmit={handleSaveBooking}
                >
                  <h6 className="fw-bold">Edit booking</h6>
                  <div className="row g-2">
                    <div className="col-md-3">
                      <label className="form-label" htmlFor="editBookingStatus">
                        Status
                      </label>
                      <select
                        id="editBookingStatus"
                        className="form-select"
                        value={editData.bookingStatus}
                        onChange={(event) =>
                          setEditData({
                            ...editData,
                            bookingStatus: event.target.value,
                          })
                        }
                      >
                        {[
                          "Pending",
                          "Confirmed",
                          "Checked In",
                          "Checked Out",
                          "Cancelled",
                        ].map((status) => (
                          <option key={status}>{status}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-3">
                      <label className="form-label" htmlFor="editCheckIn">
                        Check-in
                      </label>
                      <input
                        id="editCheckIn"
                        className="form-control"
                        type="datetime-local"
                        required
                        value={editData.checkIn}
                        onChange={(event) =>
                          setEditData({
                            ...editData,
                            checkIn: event.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label" htmlFor="editCheckOut">
                        Check-out
                      </label>
                      <input
                        id="editCheckOut"
                        className="form-control"
                        type="datetime-local"
                        required
                        value={editData.checkOut}
                        onChange={(event) =>
                          setEditData({
                            ...editData,
                            checkOut: event.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label" htmlFor="editGuestsCount">
                        Guests
                      </label>
                      <input
                        id="editGuestsCount"
                        className="form-control"
                        type="number"
                        min="1"
                        required
                        value={editData.guestsCount}
                        onChange={(event) =>
                          setEditData({
                            ...editData,
                            guestsCount: event.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label" htmlFor="editTotalAmount">
                        Total amount
                      </label>
                      <input
                        id="editTotalAmount"
                        className="form-control"
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        value={editData.totalAmount}
                        onChange={(event) =>
                          setEditData({
                            ...editData,
                            totalAmount: event.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label" htmlFor="editPaymentStatus">
                        Payment status
                      </label>
                      <select
                        id="editPaymentStatus"
                        className="form-select"
                        value={editData.paymentStatus}
                        onChange={(event) =>
                          setEditData({
                            ...editData,
                            paymentStatus: event.target.value,
                          })
                        }
                      >
                        {["Paid", "Pending", "Partially Paid"].map((status) => (
                          <option key={status}>{status}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-3">
                      <label className="form-label" htmlFor="editPaymentMethod">
                        Payment method
                      </label>
                      <select
                        id="editPaymentMethod"
                        className="form-select"
                        value={editData.paymentMethod}
                        onChange={(event) =>
                          setEditData({
                            ...editData,
                            paymentMethod: event.target.value,
                          })
                        }
                      >
                        {["Card", "Cash", "Bank Transfer"].map((method) => (
                          <option key={method}>{method}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-9">
                      <label className="form-label" htmlFor="editNotes">
                        Notes
                      </label>
                      <textarea
                        id="editNotes"
                        className="form-control"
                        value={editData.notes}
                        onChange={(event) =>
                          setEditData({
                            ...editData,
                            notes: event.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                  <div className="d-flex justify-content-end gap-2 mt-3">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() => setIsEditing(false)}
                    >
                      Discard
                    </button>
                    <button
                      type="submit"
                      className="btn btn-sm btn-primary"
                      disabled={isSaving}
                    >
                      {isSaving ? "Saving..." : "Save booking"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          <div className="col-12">
            <div className={styles.cardCustom}>
              <div className="d-flex flex-column flex-md-row justify-content-between align-items-stretch align-items-md-center gap-3 mb-3">
                <h2 className="admin-section-title">Booking History</h2>
                <div className="d-flex gap-2">
                  <input
                    type="search"
                    className="form-control form-control-sm"
                    style={{ width: "100%", maxWidth: 280 }}
                    placeholder="Search guest, status, etc"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                  />
                  <Link
                    to="/add-guest"
                    className="btn btn-sm btn-success text-nowrap"
                  >
                    add new guest
                  </Link>
                </div>
              </div>

              <div className="table-responsive">
                <table className="table table-hover align-middle admin-table">
                  <thead>
                    <tr>
                      <th>Image</th>
                      <th>Booking ID</th>
                      <th>Booking Date</th>
                      <th>Room Type</th>
                      <th>Room Number</th>
                      <th>Check-In</th>
                      <th>Check-Out</th>
                      <th>Guests</th>
                      <th></th>
                    </tr>
                  </thead>
                  {isLoading ?
                    <tbody>
                      <tr>
                        <td colSpan="9" className="text-center text-muted py-4">
                          Loading bookings...
                        </td>
                      </tr>
                    </tbody>
                  : filteredGuests.length === 0 ?
                    <tbody>
                      <tr>
                        <td colSpan="9" className="text-center text-muted py-4">
                          {error ||
                            (guests.length ?
                              "No bookings match your search."
                            : "No bookings found.")}
                        </td>
                      </tr>
                    </tbody>
                  : filteredGuests.map((guest) => {
                      const guestUniqueId = guest?.booking_code;
                      const isSelected = selectedGuestId === guestUniqueId;
                      return (
                        <tbody
                          key={guest.booking_id || guestUniqueId}
                          onClick={() => {
                            setSelectedGuestId(guestUniqueId);
                            setCurrentGuest(guest);
                          }}
                          style={{
                            cursor: "pointer",
                            backgroundColor: isSelected ? "#c9c9c9" : "#ffffff",
                          }}
                        >
                          <tr>
                            <td>
                              <img
                                src={
                                  guest?.room_image ||
                                  "https://via.placeholder.com/100?text=Room"
                                }
                                className={styles.tableImg}
                                alt="Room"
                              />
                            </td>
                            <td className="fw-bold">{guest?.booking_code}</td>
                            <td>{formatDate(guest?.booking_created_at)}</td>
                            <td>
                              <span className={styles.badgeCustom}>
                                {guest?.room_type_name}
                              </span>
                            </td>
                            <td>Room {guest?.room_number}</td>
                            <td>{formatDate(guest?.check_in, true)}</td>
                            <td>{formatDate(guest?.check_out, true)}</td>
                            <td>{guest?.guests_count} Guests</td>
                            <td>
                              <i className="bi bi-three-dots text-muted"></i>
                            </td>
                          </tr>
                        </tbody>
                      );
                    })
                  }
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
      {toastMessage && (
        <div className={styles.toast} role="status" aria-live="polite">
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage("")}
            aria-label="Dismiss notification"
          >
            &times;
          </button>
        </div>
      )}
      {previewImage && (
        <div
          className={styles.previewOverlay}
          role="presentation"
          onClick={() => setPreviewImage(null)}
        >
          <button
            type="button"
            className={styles.previewClose}
            onClick={() => setPreviewImage(null)}
            aria-label="Close image preview"
          >
            &times;
          </button>
          <img
            src={previewImage.imageUrl}
            alt={`${previewImage.side} of guest ID, full-size preview`}
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}

export default Reservation;
