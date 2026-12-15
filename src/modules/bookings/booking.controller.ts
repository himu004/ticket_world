import { RequestHandler } from "express";
import { bookingService } from "./booking.service";
import { bookingValidation } from "./booking.validation";

const createBooking: RequestHandler = async (req, res, next) => {
  try {
    const payload = bookingValidation.validateCreateBooking(req.body || {});
    const result = await bookingService.createBooking(payload, req.user!.id);

    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const bookingController = {
  createBooking,
};
