import { useEffect, useMemo, useState } from "react";
import styles from "./housekeeping.module.css";
import {
  getHousekeepingRooms,
  updateHousekeepingRoom,
} from "../../../services/Operations.service.js";
import { useAuth } from "../../../auth/AuthContext.jsx";

function HouseKeeping() {
  const { role } = useAuth();
  const canUpdateHousekeeping = role === "admin" || role === "housekeeper";
  const [rooms, setRooms] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingRoomId, setSavingRoomId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    const loadRooms = async () => {
      try {
        const result = await getHousekeepingRooms();
        if (active) setRooms(Array.isArray(result) ? result : []);
      } catch (requestError) {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              "Housekeeping rooms could not be loaded.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadRooms();
    return () => {
      active = false;
    };
  }, []);

  const visibleRooms = useMemo(
    () =>
      rooms.filter((room) => {
        const matchesSearch = [
          room.room_number,
          room.room_type,
          room.floor,
        ].some((value) =>
          value?.toLowerCase().includes(searchTerm.toLowerCase()),
        );
        return (
          matchesSearch &&
          (!statusFilter || room.housekeeping_status === statusFilter) &&
          (!priorityFilter || room.priority === priorityFilter)
        );
      }),
    [rooms, searchTerm, statusFilter, priorityFilter],
  );

  const saveRoom = async (room, changes) => {
    const updatedRoom = { ...room, ...changes };
    setSavingRoomId(room.room_id);
    setError("");
    setMessage("");
    try {
      const result = await updateHousekeepingRoom(room.room_id, {
        housekeepingStatus: updatedRoom.housekeeping_status,
        priority: updatedRoom.priority,
        notes: updatedRoom.notes || "",
      });
      setRooms((previous) =>
        previous.map((item) =>
          item.room_id === room.room_id ? updatedRoom : item,
        ),
      );
      setMessage(result.message);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Room housekeeping details could not be saved.",
      );
    } finally {
      setSavingRoomId(null);
    }
  };

  return (
    <div className={styles["main-content"]}>
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-stretch align-items-sm-center mb-4 gap-3">
        <h1 className="admin-page-title">Housekeeping</h1>
      </div>

      {(error || message) && (
        <div
          className={`alert ${error ? "alert-danger" : "alert-success"}`}
          role={error ? "alert" : "status"}
        >
          {error || message}
        </div>
      )}

      <section className={styles["card-custom"]}>
        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-stretch align-items-lg-center mb-4 gap-2">
          <input
            type="search"
            className={`form-control ${styles["search-input"]}`}
            style={{ width: "100%", maxWidth: 280 }}
            placeholder="Search room, floor, or type"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            aria-label="Search housekeeping rooms"
          />
          <div className="d-flex gap-2 flex-wrap">
            <select
              className="form-select"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter housekeeping status"
            >
              <option value="">All statuses</option>
              {["Needs Cleaning", "Cleaning in Progress", "Ready"].map(
                (status) => (
                  <option key={status}>{status}</option>
                ),
              )}
            </select>
            <select
              className="form-select"
              value={priorityFilter}
              onChange={(event) => setPriorityFilter(event.target.value)}
              aria-label="Filter priority"
            >
              <option value="">All priorities</option>
              {["High", "Medium", "Low"].map((priority) => (
                <option key={priority}>{priority}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle admin-table">
            <thead>
              <tr>
                <th>Room number</th>
                <th>Room type</th>
                <th>Housekeeping status</th>
                <th>Priority</th>
                <th>Floor</th>
                <th>Reservation status</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {visibleRooms.map((room) => (
                <tr key={room.room_id}>
                  <td className="fw-bold">{room.room_number}</td>
                  <td>{room.room_type}</td>
                  <td>
                    <select
                      className="form-select form-select-sm"
                      value={room.housekeeping_status}
                      disabled={
                        !canUpdateHousekeeping || savingRoomId === room.room_id
                      }
                      onChange={(event) =>
                        saveRoom(room, {
                          housekeeping_status: event.target.value,
                        })
                      }
                      aria-label={`Housekeeping status for ${room.room_number}`}
                    >
                      {["Needs Cleaning", "Cleaning in Progress", "Ready"].map(
                        (status) => (
                          <option key={status}>{status}</option>
                        ),
                      )}
                    </select>
                  </td>
                  <td>
                    <select
                      className="form-select form-select-sm"
                      value={room.priority}
                      disabled={
                        !canUpdateHousekeeping || savingRoomId === room.room_id
                      }
                      onChange={(event) =>
                        saveRoom(room, { priority: event.target.value })
                      }
                      aria-label={`Priority for ${room.room_number}`}
                    >
                      {["High", "Medium", "Low"].map((priority) => (
                        <option key={priority}>{priority}</option>
                      ))}
                    </select>
                  </td>
                  <td>{room.floor}</td>
                  <td>{room.reservation_status}</td>
                  <td>
                    <input
                      className="form-control form-control-sm"
                      value={room.notes || ""}
                      onChange={(event) =>
                        canUpdateHousekeeping &&
                        setRooms((previous) =>
                          previous.map((item) =>
                            item.room_id === room.room_id ?
                              { ...item, notes: event.target.value }
                            : item,
                          ),
                        )
                      }
                      disabled={!canUpdateHousekeeping}
                      onBlur={(event) =>
                        canUpdateHousekeeping &&
                        saveRoom(room, { notes: event.target.value })
                      }
                      aria-label={`Notes for ${room.room_number}`}
                    />
                  </td>
                </tr>
              ))}
              {loading && (
                <tr>
                  <td colSpan="7" className="text-center py-4">
                    Loading rooms...
                  </td>
                </tr>
              )}
              {!loading && visibleRooms.length === 0 && (
                <tr>
                  <td colSpan="7" className="text-center text-muted py-4">
                    No rooms match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="text-muted small">
          Showing {visibleRooms.length} of {rooms.length} rooms
        </div>
      </section>
    </div>
  );
}

export default HouseKeeping;
