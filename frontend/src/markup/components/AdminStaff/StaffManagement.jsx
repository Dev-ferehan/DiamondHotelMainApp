import { useEffect, useState } from "react";
import {
  createStaff,
  deactivateStaff,
  getStaff,
  setStaffActive,
  updateStaff,
} from "../../../services/Staff.service.js";

const initialForm = {
  fullName: "",
  email: "",
  phoneNumber: "",
  address: "",
  role: "receptionist",
  password: "",
};

function StaffManagement() {
  const [staff, setStaff] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadStaff = async () => {
    try {
      const result = await getStaff();
      setStaff(Array.isArray(result.data) ? result.data : []);
      setError("");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Staff could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    getStaff()
      .then((result) => {
        if (!active) return;
        setStaff(Array.isArray(result.data) ? result.data : []);
        setError("");
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              "Staff could not be loaded.",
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

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      if (editingId) {
        const { password: _password, ...profile } = form;
        await updateStaff(editingId, profile);
        setNotice("Staff account updated.");
      } else {
        await createStaff(form);
        setNotice("Staff account created.");
      }
      setForm(initialForm);
      setEditingId(null);
      await loadStaff();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Staff account could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  };

  const beginEdit = (member) => {
    setEditingId(member.id);
    setForm({
      fullName: member.fullName || "",
      email: member.email || "",
      phoneNumber: member.phoneNumber || "",
      address: member.address || "",
      role: member.role || "receptionist",
      password: "",
    });
    setNotice("");
    setError("");
  };

  const handleStatus = async (member, isActive) => {
    setError("");
    try {
      await setStaffActive(member.id, isActive);
      setStaff((previous) =>
        previous.map((item) =>
          item.id === member.id ?
            { ...item, isActive: Number(isActive) }
          : item,
        ),
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Staff status could not be updated.",
      );
    }
  };

  const handleDeactivate = async (member) => {
    if (!window.confirm(`Deactivate ${member.fullName}'s account?`)) return;
    setError("");
    try {
      await deactivateStaff(member.id);
      setStaff((previous) =>
        previous.map((item) =>
          item.id === member.id ? { ...item, isActive: 0 } : item,
        ),
      );
      setNotice("Staff account deactivated.");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Staff account could not be deactivated.",
      );
    }
  };

  return (
    <section className="container-fluid py-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-4">
        <div>
          <h1 className="admin-page-title">Staff management</h1>
          <p className="text-muted mb-0">
            Create and manage receptionist and housekeeping accounts.
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="alert alert-success" role="status">
          {notice}
        </div>
      )}

      <div className="row g-4">
        <div className="col-12 col-xl-4">
          <section className="card border-0 shadow-sm h-100">
            <div className="card-body p-4">
              <h2 className="admin-section-title mb-3">
                {editingId ? "Edit staff account" : "Add staff account"}
              </h2>
              <form onSubmit={handleSubmit}>
                <label className="form-label" htmlFor="staff-full-name">
                  Full name
                </label>
                <input
                  id="staff-full-name"
                  className="form-control mb-3"
                  required
                  maxLength={100}
                  value={form.fullName}
                  onChange={(event) =>
                    setForm({ ...form, fullName: event.target.value })
                  }
                />

                <label className="form-label" htmlFor="staff-email">
                  Email
                </label>
                <input
                  id="staff-email"
                  className="form-control mb-3"
                  type="email"
                  required
                  value={form.email}
                  onChange={(event) =>
                    setForm({ ...form, email: event.target.value })
                  }
                />

                <label className="form-label" htmlFor="staff-phone">
                  Phone
                </label>
                <input
                  id="staff-phone"
                  className="form-control mb-3"
                  type="tel"
                  required
                  value={form.phoneNumber}
                  onChange={(event) =>
                    setForm({ ...form, phoneNumber: event.target.value })
                  }
                />

                <label className="form-label" htmlFor="staff-address">
                  Address
                </label>
                <input
                  id="staff-address"
                  className="form-control mb-3"
                  value={form.address}
                  onChange={(event) =>
                    setForm({ ...form, address: event.target.value })
                  }
                />

                <label className="form-label" htmlFor="staff-role">
                  Role
                </label>
                <select
                  id="staff-role"
                  className="form-select mb-3"
                  value={form.role}
                  onChange={(event) =>
                    setForm({ ...form, role: event.target.value })
                  }
                >
                  <option value="receptionist">Receptionist</option>
                  <option value="housekeeper">Housekeeper</option>
                </select>

                {!editingId && (
                  <>
                    <label className="form-label" htmlFor="staff-password">
                      Temporary password
                    </label>
                    <input
                      id="staff-password"
                      className="form-control mb-3"
                      type="password"
                      minLength={8}
                      maxLength={72}
                      autoComplete="new-password"
                      required
                      value={form.password}
                      onChange={(event) =>
                        setForm({ ...form, password: event.target.value })
                      }
                    />
                  </>
                )}

                <div className="d-flex gap-2 mt-4">
                  <button
                    className="btn btn-primary"
                    type="submit"
                    disabled={saving}
                  >
                    {saving ?
                      "Saving..."
                    : editingId ?
                      "Save changes"
                    : "Create account"}
                  </button>
                  {editingId && (
                    <button
                      className="btn btn-outline-secondary"
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setForm(initialForm);
                      }}
                    >
                      Cancel edit
                    </button>
                  )}
                </div>
              </form>
            </div>
          </section>
        </div>

        <div className="col-12 col-xl-8">
          <section className="card border-0 shadow-sm">
            <div className="card-header bg-white border-0 py-3">
              <h2 className="admin-section-title">Staff accounts</h2>
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle admin-table mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((member) => {
                    const active = Number(member.isActive) === 1;
                    return (
                      <tr key={member.id}>
                        <td className="fw-semibold">{member.fullName}</td>
                        <td>{member.email}</td>
                        <td>{member.phoneNumber}</td>
                        <td className="text-capitalize">{member.role}</td>
                        <td>
                          <span
                            className={`badge ${active ? "bg-success" : "bg-secondary"}`}
                          >
                            {active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td>
                          <div className="d-flex flex-wrap gap-2">
                            <button
                              className="btn btn-sm btn-outline-primary"
                              type="button"
                              onClick={() => beginEdit(member)}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-sm btn-outline-secondary"
                              type="button"
                              onClick={() => handleStatus(member, !active)}
                            >
                              {active ? "Disable" : "Enable"}
                            </button>
                            {active && (
                              <button
                                className="btn btn-sm btn-outline-danger"
                                type="button"
                                onClick={() => handleDeactivate(member)}
                              >
                                Deactivate
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {!loading && staff.length === 0 && (
                    <tr>
                      <td colSpan="6" className="text-center text-muted py-4">
                        No staff accounts found.
                      </td>
                    </tr>
                  )}
                  {loading && (
                    <tr>
                      <td colSpan="6" className="text-center text-muted py-4">
                        Loading staff...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}

export default StaffManagement;
