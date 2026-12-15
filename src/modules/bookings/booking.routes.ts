import { Router } from "express";
import { bookingController } from "./booking.controller";
import { authMiddleware } from "../../middlewares/auth.middleware";

const bookingRouter = Router();

bookingRouter.post(
  "/",
  authMiddleware.verifyToken,
  authMiddleware.authorizedRoles("attendee", "organizer"),
  bookingController.createBooking,
);

export default bookingRouter;
