import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../auth/AuthContext.jsx";

function AdminUserMenu({ dark = false }) {
  const navigate = useNavigate();
  const { user, role, signOut } = useAuth();
  const name =
    user?.fullName || user?.full_name || user?.email || "Staff member";
  const displayRole =
    role ? role.charAt(0).toUpperCase() + role.slice(1) : "Staff";

  const handleLogout = () => {
    signOut();
    navigate("/login", { replace: true });
  };

  return (
    <div className="d-flex align-items-center gap-3">
      <div className="d-flex align-items-center gap-2">
        <span
          className="rounded-circle bg-secondary text-white d-inline-flex align-items-center justify-content-center"
          style={{ width: 36, height: 36 }}
          aria-hidden="true"
        >
          {name.charAt(0).toUpperCase()}
        </span>
        <div>
          <div
            className={`fw-bold ${dark ? "text-white" : "text-dark"}`}
            style={{ fontSize: "0.85rem" }}
          >
            {name}
          </div>
          <div
            className={dark ? "text-white-50" : "text-muted"}
            style={{ fontSize: "0.75rem" }}
          >
            {displayRole}
          </div>
        </div>
      </div>
      <button
        type="button"
        className="btn btn-sm btn-outline-secondary"
        onClick={handleLogout}
      >
        <i className="bi bi-box-arrow-right me-1" aria-hidden="true"></i>
        Logout
      </button>
    </div>
  );
}

export default AdminUserMenu;
