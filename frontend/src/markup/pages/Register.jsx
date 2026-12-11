import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Header from "../components/Header/Header";
import { registerCustomer } from "../../services/Registeration.service.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { useNavigate } from "react-router-dom";

function Register() {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    address: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedRedirect = searchParams.get("redirect");
  const returnTo =
    requestedRedirect?.startsWith("/") && !requestedRedirect.startsWith("//") ?
      requestedRedirect
    : "/";


  const handleChange = (e) => {
    const { id, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [id]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match!");
      return;
    }
    setLoading(true);

    try {
      const { confirmPassword: _confirmPassword, ...registration } = formData;

      const data = await registerCustomer(registration);

      if (data.success) {
        signIn({ user: data.user, token: data.token });
        setSuccessMessage(data.message || "Registration successful!");
        window.setTimeout(() => navigate(returnTo, { replace: true }), 900);
      } else {
        setError(data.message || "Registration failed. Please try again.");
      }
    } catch (err) {
      const errorMessage =
        err.response?.data?.message ||
        "Something went wrong. Please try again.";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Header />
      <div className="min-vh-100 d-flex flex-column justify-content-between">
        <div id="layoutAuthentication">
          <div id="layoutAuthentication_content">
            <main>
              <div className="container">
                <div className="row justify-content-center">
                  <div className="col-lg-7">
                    <div className="card shadow-lg border-0 rounded-lg mt-5">
                      {/* Header Section */}
                      <div className="card-header text-center py-4 bg-white border-bottom-0">
                        <h2 className="text-warning text-uppercase fw-bold m-0">
                          Diamond <span className="text-dark">Hotel</span>
                        </h2>
                        <p className="text-muted small mt-1 mb-0">
                          Create an account to book rooms and manage your
                          reservations.
                        </p>
                      </div>

                      <div className="card-body px-4 py-3">
                        {/* 3. Error Alert */}
                        {error && (
                          <div
                            className="alert alert-danger p-2 small text-center"
                            role="alert"
                          >
                            {error}
                          </div>
                        )}

                        {/* 4. Success Alert */}
                        {successMessage && (
                          <div
                            className="alert alert-success p-2 small text-center"
                            role="alert"
                          >
                            {successMessage}
                          </div>
                        )}

                        <form onSubmit={handleSubmit}>
                          <div className="form-floating mb-3">
                            <input
                              className="form-control"
                              id="fullName"
                              type="text"
                              placeholder="Full name"
                              value={formData.fullName}
                              onChange={handleChange}
                              autoComplete="name"
                              maxLength={100}
                              required
                            />
                            <label htmlFor="fullName">Full name</label>
                          </div>

                          {/* Email Address */}
                          <div className="form-floating mb-3">
                            <input
                              className="form-control"
                              id="email"
                              type="email"
                              placeholder="name@example.com"
                              value={formData.email}
                              onChange={handleChange}
                              required
                            />
                            <label htmlFor="email">Email address</label>
                          </div>

                          <div className="form-floating mb-3">
                            <input
                              className="form-control"
                              id="address"
                              type="text"
                              placeholder="Address"
                              value={formData.address}
                              onChange={handleChange}
                              autoComplete="street-address"
                              maxLength={255}
                              required
                            />
                            <label htmlFor="address">Address</label>
                          </div>

                          {/* Phone Number */}
                          <div className="form-floating mb-3">
                            <input
                              className="form-control"
                              id="phoneNumber"
                              type="tel"
                              placeholder="+251..."
                              value={formData.phoneNumber}
                              onChange={handleChange}
                              required
                            />
                            <label htmlFor="phoneNumber">
                              Phone Number (+251...)
                            </label>
                          </div>

                          {/* Password & Confirm Password */}
                          <div className="row mb-3">
                            <div className="col-md-6">
                              <div className="form-floating mb-3 mb-md-0">
                                <input
                                  className="form-control"
                                  id="password"
                                  type="password"
                                  placeholder="Create a password"
                                  value={formData.password}
                                  onChange={handleChange}
                                  minLength={8}
                                  maxLength={72}
                                  autoComplete="new-password"
                                  required
                                />
                                <label htmlFor="password">Password</label>
                              </div>
                            </div>
                            <div className="col-md-6">
                              <div className="form-floating mb-3 mb-md-0">
                                <input
                                  className="form-control"
                                  id="confirmPassword"
                                  type="password"
                                  placeholder="Confirm password"
                                  value={formData.confirmPassword}
                                  onChange={handleChange}
                                  minLength={8}
                                  maxLength={72}
                                  autoComplete="new-password"
                                  required
                                />
                                <label htmlFor="confirmPassword">
                                  Confirm Password
                                </label>
                              </div>
                            </div>
                          </div>

                          {/* Submit Button */}
                          <div className="mt-4 mb-0">
                            <div className="d-grid">
                              <button
                                type="submit"
                                className="btn btn-warning text-white fw-bold btn-block py-3"
                                disabled={loading}
                              >
                                {loading ?
                                  "Creating account..."
                                : "Create Account"}
                              </button>
                            </div>
                          </div>
                        </form>
                      </div>

                      {/* Footer Section */}
                      <div className="card-footer text-center py-3 bg-light border-top-0">
                        <div className="small">
                          Have an account?{" "}
                          <Link
                            to={
                              returnTo !== "/" ?
                                `/login?redirect=${encodeURIComponent(returnTo)}`
                              : "/login"
                            }
                            className="text-warning fw-bold text-decoration-none"
                          >
                            Go to login
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </main>
          </div>
        </div>

        {/* Footer */}
        <footer className="py-3 bg-light mt-auto">
          <div className="container-fluid px-4">
            <div className="d-flex align-items-center justify-content-between small text-muted">
              <div>
                Copyright &copy; Diamond Hotel {new Date().getFullYear()}
              </div>
              <div>
                <Link
                  to="/privacy"
                  className="text-muted text-decoration-none me-2"
                >
                  Privacy Policy
                </Link>
                &middot;
                <Link
                  to="/terms"
                  className="text-muted text-decoration-none ms-2"
                >
                  Terms &amp; Conditions
                </Link>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}

export default Register;
