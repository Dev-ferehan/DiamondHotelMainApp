import React, { useState } from "react";
import { useAuth } from "../../../auth/AuthContext.jsx";
import { submitTestimonial } from "../../../services/Public.service.js";

function NewLetter() {
  const { user } = useAuth();
  const [guestName, setGuestName] = useState(user?.fullName || "");
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setStatusMessage("");
    setSubmitting(true);
    try {
      const result = await submitTestimonial({
        guestName,
        rating: Number(rating),
        comment,
      });
      setStatusMessage(
        result.message || "Thank you. Your feedback is awaiting review.",
      );
      setGuestName(user?.fullName || "");
      setRating("5");
      setComment("");
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          "Your feedback could not be submitted.",
      );
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <>
      <div>
        {/* <!-- Call Back Request Start --> */}
        <div
          className="container newsletter mt-5 wow fadeIn"
          data-wow-delay="0.1s"
        >
          <div className="row justify-content-center">
            <div className="col-lg-10 border rounded p-1">
              <div className="border rounded text-center p-1">
                <div className="bg-white rounded text-center p-5">
                  <h3 className="mb-4">
                    Share Your{" "}
                    <span className="text-primary text-uppercase">
                      Feedback
                    </span>
                  </h3>
                  <form onSubmit={handleSubmit}>
                    <div
                      className="position-relative mx-auto"
                      style={{ maxWidth: "400px" }}
                    >
                      <input
                        value={guestName}
                        onChange={(event) => setGuestName(event.target.value)}
                        className="form-control w-100 py-2 ps-4 pe-5"
                        type="text"
                        placeholder="Guest name"
                        aria-label="Guest name"
                        maxLength={100}
                        required
                      />
                      <select
                        value={rating}
                        onChange={(event) => setRating(event.target.value)}
                        className="form-control w-100 py-2 ps-4 pe-5"
                        aria-label="Rating"
                        required
                      >
                        {[5, 4, 3, 2, 1].map((value) => (
                          <option key={value} value={value}>
                            {value} {value === 1 ? "star" : "stars"}
                          </option>
                        ))}
                      </select>
                      <div className="position-relative mx-auto">
                        <textarea
                          value={comment}
                          onChange={(event) => setComment(event.target.value)}
                          className="form-control w-100 py-3 ps-4 pe-5"
                          placeholder="Write your review or comment"
                          aria-label="Review or comment"
                          rows={3}
                          maxLength={3000}
                          required
                        /> 
                 
                 
                      </div>
                    </div>
                    {errorMessage && (
                      <p className="text-danger small mt-2 mb-0" role="alert">
                        {errorMessage}
                      </p>
                    )}
                    {statusMessage && (
                      <p className="text-success small mt-2 mb-0" role="status">
                        {statusMessage}
                      </p>
                    )}
                           <button
                          type="submit"
                          disabled={submitting}
                          className="btn btn-primary py-2 px-5  top-0 end-0 mt-2 me-2"
                        >
                          {submitting ? "Submitting..." : "Send Feedback"}
                        </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* <!-- Call Back Request End --> */}
      </div>
    </>
  );
}

export default NewLetter;
