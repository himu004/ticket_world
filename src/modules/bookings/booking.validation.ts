import AppError, { FieldError } from "../../utils/AppError";
import { ICreateBookingPayload } from "./booking.interface";

const isPositiveInteger = (value: unknown) => {
  return typeof value === "number" && Number.isInteger(value) && value >= 1;
};

const validateCreateBooking = (body: any): ICreateBookingPayload => {
  const errors: FieldError[] = [];

  if (!isPositiveInteger(body.event_id)) {
    errors.push({
      field: "event_id",
      message: "event_id must be a positive integer",
    });
  }
  if (!isPositiveInteger(body.tickets_booked)) {
    errors.push({ field: "tickets_booked", message: "Must be at least 1" });
  }

  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  return {
    event_id: body.event_id,
    tickets_booked: body.tickets_booked,
  };
};

export const bookingValidation = { validateCreateBooking };