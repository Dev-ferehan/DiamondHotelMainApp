import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import styles from "./adminRoom.module.css";
import { getRoomTypeService } from "../../../services/RoomService.js";
import { useAuth } from "../../../auth/AuthContext.jsx";
function AdminRoom() {
  const { role } = useAuth();
  const canManageRooms = role === "admin";
  const [rooms, setRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [roomTypeFilter, setRoomTypeFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // 1. Fetch Rooms Data from Database
  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const response = await getRoomTypeService();
        const data = Array.isArray(response.rooms) ? response.rooms : [];

        setRooms(data);

        if (data && data.length > 0) {
          setSelectedRoom(data[0]);
        }
      } catch (err) {
        console.error("Error fetching rooms:", err);
        setError("error fetching rooms");
      } finally {
        setLoading(false);
      }
    };

    fetchRooms();
  }, []);

  const roomTypes = [
    ...new Set(rooms.map((room) => room.room_type).filter(Boolean)),
  ];
  const filteredRooms = rooms.filter(
    (room) => !roomTypeFilter || room.room_type === roomTypeFilter,
  );

  if (loading) {
    return <div className="text-center p-5">Loading...</div>;
  }

  if (error) {
    return <div className="text-center p-5 text-danger">{error}</div>;
  }
  return (
    <div>
      <div className={styles["main-content"]}>
        {/* Header Section */}
        <div className="d-flex align-items-center mb-3">
          <h1 className="admin-page-title">Rooms</h1>
        </div>

        {/* Action Controls */}
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-stretch align-items-sm-center gap-2 mb-3">
          <div className="d-flex gap-2">
            <select
              className={`form-select ${styles["btn-filter-dropdown"]}`}
              value={roomTypeFilter}
              onChange={(event) => {
                const filter = event.target.value;
                setRoomTypeFilter(filter);
                const nextRoom = rooms.find(
                  (room) => !filter || room.room_type === filter,
                );
                if (nextRoom) setSelectedRoom(nextRoom);
              }}
              aria-label="Filter rooms by type"
            >
              <option value="">All room types</option>
              {roomTypes.map((roomType) => (
                <option key={roomType}>{roomType}</option>
              ))}
            </select>
          </div>
          {canManageRooms && (
            <Link
              to="/add-room"
              className={`btn ${styles["btn-lime"]} px-3 py-1 fw-bold`}
              style={{ fontSize: "0.85rem" }}
            >
              + Add Room
            </Link>
          )}
        </div>

        {/* Content Layout */}
        <div className="row g-3">
          {/* Left Column - Room List */}
          <div className="col-12 col-lg-5">
            {filteredRooms.map((room) => {
              const isSelected =
                selectedRoom &&
                room &&
                (selectedRoom.id ?? selectedRoom.room_id) ===
                  (room.id ?? room.room_id);

              return (
                <div
                  key={room.room_id ?? room.id}
                  onClick={() => setSelectedRoom(room)}
                  className={`${styles["room-card"]} ${
                    isSelected ? styles["active"] : ""
                  }`}
                >
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <h2 className="admin-section-title mb-0">
                      {room?.room_type}
                    </h2>
                    <span className={styles[`badge-${room?.room_status}`]}>
                      {room?.room_status}
                    </span>
                  </div>
                  <p
                    className="text-muted mb-2"
                    style={{ fontSize: "0.75rem" }}
                  >
                    {room?.short_description}
                  </p>
                  <div className="fw-bold fs-8 text-dark">
                    ${room?.price_per_night}/night
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column - Selected Room Details */}
          <div className="col-12 col-lg-7">
            {selectedRoom ?
              <div className={styles["detail-card"]}>
                <div className="d-flex justify-content-between align-items-start mb-2">
                  <div>
                    <span className="text-muted" style={{ fontSize: "0.8rem" }}>
                      Room Detail
                    </span>
                    <div className="d-flex align-items-center gap-2">
                      <h2 className="admin-section-title">
                        {selectedRoom?.room_type}
                      </h2>
                      <span
                        className={styles[`badge-${selectedRoom?.room_status}`]}
                      >
                        {selectedRoom?.room_status}
                      </span>
                    </div>
                    <small className="text-muted">
                      Room number: <strong>{selectedRoom?.room_number}</strong>
                    </small>
                  </div>
                  {canManageRooms && (
                    <Link
                      to="/edit-room"
                      state={{ room: selectedRoom }}
                      className={`btn ${styles["btn-lime"]} btn-sm px-3 fw-bold`}
                      style={{ fontSize: "0.85rem" }}
                    >
                      Edit
                    </Link>
                  )}
                </div>

                {/* Image Gallery */}
                {(() => {
                  const imageList =
                    selectedRoom?.images ? selectedRoom.images.split(",") : [];
                  const mainImage = imageList[0]?.trim();

                  return (
                    <div className="row g-2 my-3">
                      <div className="col-12 col-md-9">
                        <img
                          src={
                            mainImage ||
                            "https://via.placeholder.com/600x400?text=No+Image"
                          }
                          className={styles["main-detail-img"]}
                          alt={selectedRoom?.title}
                          style={{
                            width: "100%",
                            height: "250px",
                            objectFit: "cover",
                            borderRadius: "8px",
                          }}
                        />
                      </div>

                      <div className="col-12 col-md-3 d-flex flex-row flex-md-column gap-2">
                        {imageList.slice(1, 4).map((imgUrl, idx) => (
                          <img
                            key={idx}
                            src={imgUrl.trim()}
                            className={styles["sub-detail-img"]}
                            alt={`Sub detail ${idx}`}
                            style={{
                              width: "100%",
                              height: "70px",
                              objectFit: "cover",
                              borderRadius: "6px",
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })()}

                <div
                  className="d-flex gap-4 text-muted mb-3"
                  style={{ fontSize: "0.85rem" }}
                >
                  <span>
                    <i className="bi bi-aspect-ratio me-1"></i>{" "}
                    {selectedRoom?.size_m2} m²
                  </span>
                  <span>
                    <i className="bi bi-border-outer me-1"></i>{" "}
                    {selectedRoom?.bed_type}
                  </span>
                  <span>
                    <i className="bi bi-people me-1"></i>
                    {selectedRoom?.max_guests} guests
                  </span>
                </div>

                <p
                  className="text-muted mb-4"
                  style={{ fontSize: "0.85rem", lineHeight: "1.5" }}
                >
                  {selectedRoom?.full_description}
                </p>

                <h6 className="fw-bold mb-2">Features</h6>
                <div className="row g-2 mb-4">
                  {selectedRoom?.features ?
                    selectedRoom.features
                      .split(/,\r?\n?|\r?\n|,/)
                      .map((feature, index) => {
                        const trimmedFeature = feature.trim();
                        if (!trimmedFeature) return null;

                        return (
                          <div
                            key={index}
                            className={`col-6 ${styles["facility-item"]}`}
                          >
                            <i
                              className={`bi bi-check-circle-fill ${styles["check-icon"]}`}
                            ></i>{" "}
                            {trimmedFeature}
                          </div>
                        );
                      })
                  : null}
                </div>

                <h6 className="fw-bold mb-2">Facilities</h6>
                <div className="row g-2 mb-4">
                  {selectedRoom?.facilities ?
                    selectedRoom.facilities
                      .split(",")
                      .map((facility, index) => {
                        const trimmedFacility = facility.trim();
                        if (!trimmedFacility) return null;

                        return (
                          <div
                            key={index}
                            className={`col-6 ${styles["facility-item"]}`}
                          >
                            <i className="bi bi-check2 text-muted me-1"></i>{" "}
                            {trimmedFacility}
                          </div>
                        );
                      })
                  : null}
                </div>

                <h6 className="fw-bold mb-2">Amenities</h6>
                <div className="row g-2 mb-4">
                  {selectedRoom?.amenities ?
                    selectedRoom.amenities.split(",").map((amenity, index) => {
                      const trimmedAmenity = amenity.trim();
                      if (!trimmedAmenity) return null;

                      return (
                        <div
                          key={index}
                          className={`col-6 ${styles["facility-item"]}`}
                        >
                          <i className="bi bi-star-fill text-warning me-1"></i>{" "}
                          {trimmedAmenity}
                        </div>
                      );
                    })
                  : null}
                </div>
              </div>
            : <div className="text-center p-5 text-muted">empty room!</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminRoom;
