import React from "react";
import { Link } from "react-router-dom";
import Header from "../components/Header/Header";
import Footer from "../components/Footer/Footer";
import NewLetter from "../components/NewLetter/NewLetter";

function Contact() {
  return (
    <>
    <Header/>
      {/* <!-- Contact Start --> */}
      <div className="container-xxl py-5">
        <div className="container">
          <div className="text-center wow fadeInUp" data-wow-delay="0.1s">
            <h6 className="section-title text-center text-primary text-uppercase">
              Contact Us
            </h6>
            <h1 className="mb-5">
              <span className="text-primary text-uppercase">Contact</span> For
              Any Query
            </h1>
          </div>
          <div className="row g-4">
            <div className="col-12">
              <div className="row gy-4">
                <div className="col-md-4">
                  <h6 className="section-title text-start text-primary text-uppercase">
                    Booking
                  </h6>
                  <p>
                    <i className="fa fa-envelope-open text-primary me-2"></i>
                    booking@diamondhotel.com
                  </p>
                </div>
                <div className="col-md-4">
                  <h6 className="section-title text-start text-primary text-uppercase">
                    General
                  </h6>
                  <p>
                    <i className="fa fa-envelope-open text-primary me-2"></i>
                  	info@diamondhotel.com
                  </p>
                </div>
                <div className="col-md-4">
                  <h6 className="section-title text-start text-primary text-uppercase">
                    Technical
                  </h6>
                  <p>
                    <i className="fa fa-envelope-open text-primary me-2"></i>
                    support@diamondhotel.com
                  </p>
                </div>
              </div>
            </div>
            
<div className="col-md-6 wow fadeIn" data-wow-delay="0.1s">
{/* <iframe src="" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe> */}
  <iframe
    title="Diamond Hotel Location - Dessie Ethiopia"
    className="position-relative rounded w-100"
    src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3914.9181555724103!2d39.63103357355687!3d11.119473352775495!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x16470b0018cb5655%3A0xf09078ecd9c72623!2sDiamond%20luxury%20hotel!5e0!3m2!1sen!2snl!4v1796975264434!5m2!1sen!2snl"
    style={{
      minHeight: "350px",
      width: "100%",
      border: 0
    }}
    loading="lazy"
    allowFullScreen
    referrerPolicy="no-referrer-when-downgrade"
  ></iframe>
</div>

            <div className="col-md-6">
              <div className="wow fadeInUp" data-wow-delay="0.2s">
                <h4 className="mb-4">
                Have questions or need assistance? Contact our team. We're always happy to help.{" "}
                  {/* <Link to="https://htmlcodex.com/downloading/?item=2085">
                    Pro Version
                  </Link>{" "} */}
                  {/* only. */}
                </h4>
                <form>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <div className="form-floating">
                        <input
                          type="text"
                          className="form-control"
                          id="name"
                          placeholder="Your Name"
                        />
                        <label for="name">Your Name</label>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="form-floating">
                        <input
                          type="email"
                          className="form-control"
                          id="email"
                          placeholder="Your Email"
                        />
                        <label for="email">Your Email</label>
                      </div>
                    </div>
                    <div className="col-12">
                      <div className="form-floating">
                        <input
                          type="text"
                          className="form-control"
                          id="subject"
                          placeholder="Subject"
                        />
                        <label for="subject">Subject</label>
                      </div>
                    </div>
                    <div className="col-12">
                      <div className="form-floating">
                        <textarea
                          className="form-control"
                          placeholder="Write your message here"
                          id="message"
                          style={{height: '150px'}}
                        ></textarea>
                        <label for="message">Message</label>
                      </div>
                    </div>
                    <div className="col-12">
                      <button
                        className="btn btn-primary w-100 py-3"
                        type="submit"
                      >
                        Send Message
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* <!-- Contact End --> */}
      <NewLetter/>
      <Footer/>
    </>
  );
}

export default Contact;
