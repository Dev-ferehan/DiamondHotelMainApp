import React, { useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import Home from "./markup/pages/Home";
import "./assets/css/bootstrap.min.css";
import "./assets/css/style.css";
import Contact from "./markup/pages/Contact";
import Booking from "./markup/pages/Booking";
import Login from "./markup/pages/Login";
import Register from "./markup/pages/Register";
import Reservation from "../src/markup/pages/admin/Reservation.jsx";
import Dashboard from "../src/markup/pages/admin/Dashboard.jsx";
import Room from "./markup/pages/admin/Room.jsx";
import AdminAddRoom from "./markup/pages/admin/AdminAddRoom.jsx";
import AdminMessages from "../src/markup/pages/admin/AdminMessages.jsx";
import AdminHouseKeeping from "../src/markup/pages/admin/AdminHouseKeeping.jsx";
import AdminInventory from "../src/markup/pages/admin/AdminInventory.jsx";
import AddGuest from "./markup/components/AddGuest/AddGuest.jsx";
import AdminLayout from "./markup/components/AdminLayout/Layout.jsx";
import ProtectedRoute from "./markup/components/ProtectedRoute/ProtectedRoute.jsx";
import EditRoom from "./markup/components/EditRoom/EditRoom.jsx";
import StaffManagement from "./markup/components/AdminStaff/StaffManagement.jsx";
function App() {
  useEffect(() => {
    if (window.WOW) {
      new window.WOW().init();
    }
  }, []);
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/booking" element={<Booking />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route element={<AdminLayout />}>
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute
                allowedRoles={["admin", "receptionist", "housekeeper"]}
              >
                <Dashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/reservation"
            element={
              <ProtectedRoute allowedRoles={["admin", "receptionist"]}>
                <Reservation />
              </ProtectedRoute>
            }
          />
          <Route
            path="/add-guest"
            element={
              <ProtectedRoute allowedRoles={["admin", "receptionist"]}>
                <AddGuest />
              </ProtectedRoute>
            }
          />
          <Route
            path="/room"
            element={
              <ProtectedRoute allowedRoles={["admin", "receptionist"]}>
                <Room />
              </ProtectedRoute>
            }
          />
          <Route
            path="/inventory"
            element={
              <ProtectedRoute allowedRoles={["admin", "receptionist"]}>
                <AdminInventory />
              </ProtectedRoute>
            }
          />

          <Route
            path="/messages"
            element={
              <ProtectedRoute
                allowedRoles={["admin", "receptionist", "housekeeper"]}
              >
                <AdminMessages />
              </ProtectedRoute>
            }
          />
          <Route
            path="/housekeeping"
            element={
              <ProtectedRoute
                allowedRoles={["admin", "receptionist", "housekeeper"]}
              >
                <AdminHouseKeeping />
              </ProtectedRoute>
            }
          />

          <Route
            path="/add-room"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminAddRoom />
              </ProtectedRoute>
            }
          />
          <Route
            path="/edit-room"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <EditRoom />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/staff"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <StaffManagement />
              </ProtectedRoute>
            }
          />
        </Route>
      </Routes>
    </>
  );
}

export default App;
