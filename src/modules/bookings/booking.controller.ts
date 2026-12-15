import { RequestHandler } from "express";
import { bookingService } from "./booking.service";
import { bookingValidation } from "./booking.validation";
import parseId from "../../utils/parseId";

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

const getMyBookings: RequestHandler = async (req, res, next) => {
  try {
    const result = await bookingService.getMyBookings(req.user!.id);

    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const cancelBooking: RequestHandler = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const result = await bookingService.cancelBooking(id, req.user!.id);

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const bookingController = {
  createBooking,
  getMyBookings,
  cancelBooking,
};
