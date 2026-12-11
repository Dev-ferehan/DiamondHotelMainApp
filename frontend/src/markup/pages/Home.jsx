import React, { useEffect, useState } from "react";
import testimonialStyles from "./homeTestimonials.module.css";
// import style from "../src/assets/css/style.css";
// import "../src/assets/css/bootstrap.min.css";
// import testimonial1 from '../../../../assets/img/testimonial-1.jpg';

import { Link } from "react-router-dom";
import Header from "../components/Header/Header";
import NewLetter from "../components/NewLetter/NewLetter";
import Footer from "../components/Footer/Footer";
import About from "../components/About/About";
import Room from "../components/Room/Room";
import Services from "../components/Services/Services";
import { getApprovedTestimonials } from "../../services/Public.service.js";
function Home() {
  const [testimonials, setTestimonials] = useState([]);
  const [cardsVisible, setCardsVisible] = useState(
    window.matchMedia("(min-width: 768px)").matches ? 3 : 1,
  );
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const [isLoopResetting, setIsLoopResetting] = useState(false);
  useEffect(() => {
    if (window.WOW) {
      new window.WOW().init();
    }
  }, []);
  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 768px)");
    const updateCardsVisible = (event) => {
      setCardsVisible(event.matches ? 3 : 1);
      setActiveTestimonial(0);
    };
    mediaQuery.addEventListener("change", updateCardsVisible);
    return () => mediaQuery.removeEventListener("change", updateCardsVisible);
  }, []);
  useEffect(() => {
    if (isCarouselPaused || testimonials.length === 0) return undefined;
    const timer = window.setInterval(() => {
      setActiveTestimonial((current) => current + 1);
    }, 3500);
    return () => window.clearInterval(timer);
  }, [cardsVisible, isCarouselPaused, testimonials.length]);
  const carouselTestimonials = [
    ...testimonials,
    ...Array.from(
      { length: cardsVisible },
      (_, index) => testimonials[index % testimonials.length],
    ),
  ];
  const resetCarouselAfterLoop = (event) => {
    if (event.target !== event.currentTarget) return;
    if (activeTestimonial === testimonials.length) {
      setIsLoopResetting(true);
      setActiveTestimonial(0);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => setIsLoopResetting(false));
      });
    }
  };
  useEffect(() => {
    let active = true;
    getApprovedTestimonials()
      .then((result) => {
        if (active) setTestimonials(Array.isArray(result) ? result : []);
      })
      .catch(() => {
        if (active) setTestimonials([]);
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <div className="container-xxl bg-white p-0">
      <div className="container-xxl bg-white p-0">
        <Header />
        {/* <!-- Carousel Start --> */}
        <div className="container-fluid p-0 mb-5">
          <div
            id="header-carousel"
            className="carousel slide"
            data-bs-ride="carousel"
          >
            <div className="carousel-inner">
              <div className="carousel-item active">
                <div style={{ width: "100%", height: "500px", my: "20px" }}>
                  <iframe
                    src="https://app.cloudpano.com/tours/F_bT4A587K?controls=0"
                    width="100%"
                    height="95%"
                    style={{ border: "none" }}
                    title="360 Hotel Virtual Tour"
                    allowFullScreen
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  ></iframe>
                </div>

                <div className="carousel-caption d-flex flex-column align-items-center justify-content-center">
                  <div className="p-3" style={{ maxWidth: "700px" }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* <!-- Carousel End --> */}
        <About />
        <Room />
        {/* <!-- Video Start --> */}
        <div
          className="container-xxl py-5 px-0 wow zoomIn"
          data-wow-delay="0.1s"
        >
          <div className="row g-0">
            <div className="col-md-6 bg-dark d-flex align-items-center">
              <div className="p-5">
                <h6 className="section-title text-start text-white text-uppercase mb-3">
                  Luxury Living
                </h6>
                <h1 className="text-white mb-4">
                  Discover Diamond Luxury Hotel
                </h1>
                <p className="text-white mb-4">
                  Experience comfort, elegance, and exceptional hospitality at
                  Diamond Luxury Hotel. Enjoy beautifully designed rooms,
                  quality service, delicious dining, and a relaxing stay in a
                  welcoming atmosphere.
                </p>
                <Link to="" className="btn btn-primary py-md-3 px-md-5 me-3">
                  Our Rooms
                </Link>
                <Link href="" className="btn btn-light py-md-3 px-md-5">
                  Book A Room
                </Link>
              </div>
            </div>
            <div className="col-md-6">
              <div className="video">
                <button
                  type="button"
                  className="btn-play"
                  data-bs-toggle="modal"
                  data-src="https://www.youtube.com/embed/DWRcNpR6Kdc"
                  data-bs-target="#videoModal"
                >
                  <span></span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div
          className="modal fade"
          id="videoModal"
          tabindex="-1"
          aria-labelledby="exampleModalLabel"
          aria-hidden="true"
        >
          <div className="modal-dialog">
            <div className="modal-content rounded-0">
              <div className="modal-header">
                <h5 className="modal-title" id="exampleModalLabel">
                  Youtube Video
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  data-bs-dismiss="modal"
                  aria-label="Close"
                ></button>
              </div>
              <div className="modal-body">
                {/* <!-- 16:9 aspect ratio --> */}
                <div className="ratio ratio-16x9">
                  <iframe
                    className="embed-responsive-item"
                    src=""
                    id="video"
                    allowfullscreen
                    allowscriptaccess="always"
                    allow="autoplay"
                  ></iframe>
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* <!-- Video end --> */}

        <Services />

        {/* <!-- Testimonial Start --> */}
        <div
          id="testimonial-section"
          className="container-xxl testimonial my-5 py-5 bg-dark wow zoomIn"
          data-wow-delay="0.1s"
        >
          <div className="container">
            <div
              className={`${testimonialStyles.carouselViewport} py-5`}
              onMouseEnter={() => setIsCarouselPaused(true)}
              onMouseLeave={() => setIsCarouselPaused(false)}
              aria-label="Guest testimonials"
            >
              {testimonials.length > 0 && (
                <div
                  className={`${testimonialStyles.carouselTrack} ${isLoopResetting ? testimonialStyles.resetTransition : ""}`}
                  onTransitionEnd={resetCarouselAfterLoop}
                  style={{
                    "--visible-cards": cardsVisible,
                    transform: `translateX(-${activeTestimonial * (100 / cardsVisible)}%)`,
                  }}
                >
                  {carouselTestimonials.map((testimonial, index) => (
                    <div
                      className={testimonialStyles.carouselSlide}
                      key={`${testimonial.id}-${index}`}
                      aria-hidden={
                        index < activeTestimonial ||
                        index >= activeTestimonial + cardsVisible
                      }
                    >
                      <article className="testimonial-item position-relative bg-white rounded overflow-hidden h-100 p-4">
                        <div
                          className="text-primary mb-2"
                          aria-label={`${testimonial.rating} out of 5 stars`}
                        >
                          {"★".repeat(Number(testimonial.rating))}
                          {"☆".repeat(5 - Number(testimonial.rating))}
                        </div>
                        <p>{testimonial.comment}</p>
                        <div className="d-flex align-items-center">
                          <div
                            className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold"
                            style={{ width: 45, height: 45 }}
                            aria-hidden="true"
                          >
                            {testimonial.guest_name
                              ?.trim()
                              ?.charAt(0)
                              ?.toUpperCase() || "G"}
                          </div>
                          <div className="ps-3">
                            <h6 className="fw-bold mb-0">
                              {testimonial.guest_name}
                            </h6>
                            <small>Verified guest</small>
                          </div>
                        </div>
                        <i
                          className="fa fa-quote-right fa-3x text-primary position-absolute end-0 bottom-0 me-4 mb-n1"
                          aria-hidden="true"
                        ></i>
                      </article>
                    </div>
                  ))}
                </div>
              )}
              {testimonials.length === 0 && (
                <p className="text-center text-white mb-0">
                  No guest reviews to display yet.
                </p>
              )}
            </div>
          </div>
        </div>
        <NewLetter />
        <Footer />
      </div>
    </div>
  );
}

export default Home;
