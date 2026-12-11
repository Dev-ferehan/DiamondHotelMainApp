import {
  listApprovedTestimonials,
  listPendingTestimonials,
  moderateTestimonial,
  submitTestimonial,
} from "../services/testimonialService.js";

export const createTestimonialController = async (req, res) => {
  try {
    return res.status(201).json(await submitTestimonial(req.body));
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Unable to submit feedback.",
    });
  }
};

export const approvedTestimonialsController = async (_req, res) => {
  try {
    return res.status(200).json(await listApprovedTestimonials());
  } catch {
    return res.status(500).json({ success: false, message: "Unable to load testimonials." });
  }
};

export const pendingTestimonialsController = async (_req, res) => {
  try {
    return res.status(200).json(await listPendingTestimonials());
  } catch {
    return res.status(500).json({ success: false, message: "Unable to load pending testimonials." });
  }
};

export const moderateTestimonialController = async (req, res) => {
  try {
    return res.status(200).json(
      await moderateTestimonial(req.params.id, req.body?.status),
    );
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Unable to moderate testimonial.",
    });
  }
};