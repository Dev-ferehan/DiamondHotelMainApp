import React, { useEffect, useState } from "react";
import styles from "./addGuest.module.css";
import { addGuest } from "../../../services/Reservation.service";
import { uploadImagesService } from "../../../services/Upload.service.js";
import { getRoomTypeService } from "../../../services/RoomService.js";
import { Link, useNavigate } from "react-router-dom";

function AddGuest() {
  const navigate = useNavigate();
  const [frontImage, setFrontImage] = useState(null);
  const [backImage, setBackImage] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [roomsLoading, setRoomsLoading] = useState(true);
  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    email: "",
    bookingStatus: "Confirmed",
    gender: "",
    nationality: "",
    idType: "Fayda ID",
    idNumber: "",
    idAttachment: [],
    roomType: "",
    roomNumber: "",
    checkIn: "",
    checkOut: "",
    guestsCount: "1",
    paymentStatus: "Pending",
    paymentMethod: "Card",
    totalAmount: "",
    notes: "",
  });

  useEffect(() => {
    let active = true;
    const loadRooms = async () => {
      try {
        const result = await getRoomTypeService();
        if (active) setRooms(Array.isArray(result.rooms) ? result.rooms : []);
      } catch (error) {
        if (active) {
          setSubmitError(
            error.response?.data?.message ||
              "Room choices could not be loaded.",
          );
        }
      } finally {
        if (active) setRoomsLoading(false);
      }
    };
    loadRooms();
    return () => {
      active = false;
    };
  }, []);

  const roomTypes = [
    ...new Set(rooms.map((room) => room.room_type).filter(Boolean)),
  ];
  const roomsForType = rooms.filter(
    (room) => room.room_type === formData.roomType,
  );

  const submitForm = async (e) => {
    e.preventDefault();
    setSubmitError("");
    setIsSubmitting(true);
    try {
      let uploadedAttachments = [];

      if (frontImage || backImage) {
        const uploadFormData = new FormData();
        if (frontImage) uploadFormData.append("images", frontImage);
        if (backImage) uploadFormData.append("images", backImage);

        console.log("Uploading ID images...");
        const uploadData = await uploadImagesService(
          uploadFormData,
          "/api/admin/upload",
        );

        uploadedAttachments = uploadData.images.map((image) => ({
          image_url: image.image_url,
        }));
      }

      const finalFormData = {
        ...formData,
        idCardFront:
          frontImage ? uploadedAttachments[0]?.image_url || null : null,
        idCardBack:
          backImage ?
            uploadedAttachments[frontImage ? 1 : 0]?.image_url || null
          : null,
      };

      const result = await addGuest(finalFormData);
      if (!result?.success) {
        throw new Error(result?.message || "Guest booking could not be saved.");
      }
      navigate("/reservation", {
        replace: true,
        state: { success: result.message },
      });
    } catch (err) {
      setSubmitError(
        err.response?.data?.message ||
          err.message ||
          "Unable to save guest booking.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Modal Container */}
      <div className={styles.modalOverlay}>
        <div className={styles.modalContainer}>
          {/* Modal Header */}
          <div className={styles.modalHeader}>
            <div>
              <h2>Add New Guest</h2>
              <p>
                Enter guest details, ID verification, and booking information.
              </p>
            </div>
            <Link to="/reservation" className={styles.closeBtn}>
              &times;
            </Link>
          </div>

          {/* Modal Body / Form */}
          <form className={styles.guestForm} onSubmit={submitForm}>
            {/* SECTION 1: Personal & Identity Info */}
            <div className={styles.formSection}>
              <h3 className={styles.sectionTitle}>
                <i className="fa-solid fa-user"></i> Guest Identity & Personal
                Info
              </h3>

              <div className={styles.formGrid}>
                <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                  <label htmlFor="fullName">Full Name *</label>
                  <input
                    onChange={(e) =>
                      setFormData({ ...formData, fullName: e.target.value })
                    }
                    type="text"
                    id="fullName"
                    placeholder="e.g. Angus Copper"
                    required
                  />
                </div>

                <div className={styles.inputGroup}>
                  <label htmlFor="phone">Phone Number *</label>
                  <input
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    type="tel"
                    id="phone"
                    placeholder="+251 912 345 678"
                    required
                  />
                </div>

                <div className={styles.inputGroup}>
                  <label htmlFor="email">Email Address</label>
                  <input
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    type="email"
                    id="email"
                    placeholder="guest@example.com"
                  />
                </div>

                <div className={styles.inputGroup}>
                  <label htmlFor="bookingStatus">Booking Status</label>
                  <select
                    id="bookingStatus"
                    required
                    value={formData.bookingStatus}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        bookingStatus: e.target.value,
                      })
                    }
                  >
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Checked In">Checked In</option>
                    <option value="Checked Out">Checked Out</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

                <div className={styles.inputGroup}>
                  <label htmlFor="gender">Gender *</label>
                  <select
                    id="gender"
                    value={formData.gender}
                    required
                    onChange={(e) =>
                      setFormData({ ...formData, gender: e.target.value })
                    }
                  >
                    <option value="" disabled>
                      Select Gender
                    </option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>

                <div className={styles.inputGroup}>
                  <label htmlFor="nationality">Nationality *</label>
                  <input
                    onChange={(e) =>
                      setFormData({ ...formData, nationality: e.target.value })
                    }
                    type="text"
                    id="nationality"
                    placeholder="e.g. Ethiopian, American"
                    required
                  />
                </div>

                <div className={styles.inputGroup}>
                  <label htmlFor="idType">ID Document Type *</label>
                  <select
                    id="idType"
                    required
                    value={formData.idType}
                    onChange={(e) =>
                      setFormData({ ...formData, idType: e.target.value })
                    }
                  >
                    <option value="Fayda ID">Fayda / Digital ID</option>
                    <option value="Passport">Passport</option>
                    <option value="Kebele ID">Kebele ID</option>
                    <option value="Driver License">Driver's License</option>
                  </select>
                </div>

                <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                  <label htmlFor="idNumber">ID / Passport Number *</label>
                  <input
                    onChange={(e) =>
                      setFormData({ ...formData, idNumber: e.target.value })
                    }
                    type="text"
                    id="idNumber"
                    placeholder="Enter ID/Passport Number"
                    required
                  />
                </div>

                <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                  <label>Upload ID Attachments (Front & Back)</label>
                  <div className={styles.attachmentGrid}>
                    {/* Front Photo */}
                    <div className={styles.fileUploadBox}>
                      <i
                        className={`fa-solid fa-id-card ${styles.uploadIcon}`}
                      ></i>
                      <p>
                        {frontImage ?
                          `Selected: ${frontImage.name}`
                        : "Upload Front Side Photo"}
                      </p>
                      <span>JPG, PNG (Max 5MB)</span>
                      <input
                        onChange={(e) => setFrontImage(e.target.files[0])}
                        type="file"
                        accept="image/*"
                      />
                    </div>

                    {/* Back Photo */}
                    <div className={styles.fileUploadBox}>
                      <i
                        className={`fa-solid fa-id-card ${styles.uploadIcon}`}
                      ></i>
                      <p>
                        {backImage ?
                          `Selected: ${backImage.name}`
                        : "Upload Back Side Photo"}
                      </p>
                      <span>JPG, PNG (Max 5MB)</span>
                      <input
                        onChange={(e) => setBackImage(e.target.files[0])}
                        type="file"
                        accept="image/*"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 2: Booking Details */}
            <div className={styles.formSection}>
              <h3 className={styles.sectionTitle}>
                <i className="fa-solid fa-bed"></i> Booking Details
              </h3>

              <div className={styles.formGrid}>
                <div className={styles.inputGroup}>
                  <label htmlFor="roomType">Room Type *</label>
                  <select
                    id="roomType"
                    required
                    value={formData.roomType}
                    disabled={roomsLoading || roomTypes.length === 0}
                    onChange={(e) =>
                      setFormData((previous) => ({
                        ...previous,
                        roomType: e.target.value,
                        roomNumber: "",
                      }))
                    }
                  >
                    <option value="">
                      {roomsLoading ? "Loading rooms..." : "Select room type"}
                    </option>
                    {roomTypes.map((roomType) => (
                      <option value={roomType} key={roomType}>
                        {roomType}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.inputGroup}>
                  <label htmlFor="roomNumber">Room Number *</label>
                  <select
                    onChange={(e) =>
                      setFormData({ ...formData, roomNumber: e.target.value })
                    }
                    id="roomNumber"
                    value={formData.roomNumber}
                    required
                    disabled={!formData.roomType}
                  >
                    <option value="">Select room number</option>
                    {roomsForType.map((room) => (
                      <option value={room.room_number} key={room.room_id}>
                        {room.room_number}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.inputGroup}>
                  <label htmlFor="checkIn">Check-In Date & Time *</label>
                  <input
                    type="datetime-local"
                    id="checkIn"
                    required
                    onChange={(e) =>
                      setFormData({ ...formData, checkIn: e.target.value })
                    }
                  />
                </div>

                <div className={styles.inputGroup}>
                  <label htmlFor="checkOut">Check-Out Date & Time *</label>
                  <input
                    type="datetime-local"
                    id="checkOut"
                    required
                    onChange={(e) =>
                      setFormData({ ...formData, checkOut: e.target.value })
                    }
                  />
                </div>

                <div className={styles.inputGroup}>
                  <label htmlFor="guestsCount">Guests </label>
                  <input
                    onChange={(e) =>
                      setFormData({ ...formData, guestsCount: e.target.value })
                    }
                    type="number"
                    id="guestsCount"
                    min="1"
                    value={formData.guestsCount}
                    required
                  />
                </div>

                <div className={styles.inputGroup}>
                  <label htmlFor="paymentStatus">Payment Status *</label>
                  <select
                    id="paymentStatus"
                    required
                    value={formData.paymentStatus}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        paymentStatus: e.target.value,
                      })
                    }
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                    <option value="Partially Paid">Partially Paid</option>
                  </select>
                </div>

                <div className={styles.inputGroup}>
                  <label htmlFor="paymentMethod">Payment Method </label>
                  <select
                    id="paymentMethod"
                    required
                    value={formData.paymentMethod}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        paymentMethod: e.target.value,
                      })
                    }
                  >
                    <option value="Card">Card</option>
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>

                <div className={styles.inputGroup}>
                  <label htmlFor="total_amount">Total Amount </label>
                  <input
                    onChange={(e) =>
                      setFormData({ ...formData, totalAmount: e.target.value })
                    }
                    type="number"
                    id="total_amount"
                    value={formData.totalAmount}
                    required
                  />
                </div>

                <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                  <label htmlFor="notes">Special Notes / Requests</label>
                  <textarea
                    onChange={(e) =>
                      setFormData({ ...formData, notes: e.target.value })
                    }
                    id="notes"
                    rows="3"
                    placeholder="e.g. Guest requested extra pillows and towels."
                  ></textarea>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className={styles.modalFooter}>
              {submitError && (
                <div className="alert alert-danger w-100 mb-0" role="alert">
                  {submitError}
                </div>
              )}
              <Link
                to="/reservation"
                className={`${styles.btn} ${styles.btnSecondary}`}
              >
                Cancel
              </Link>
              <button
                type="submit"
                className={`${styles.btn} ${styles.btnPrimary}`}
                disabled={isSubmitting}
              >
                {isSubmitting ? "Saving..." : "Save Guest"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

export default AddGuest;
