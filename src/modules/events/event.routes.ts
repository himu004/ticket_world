import { Router } from "express";
import { eventController } from "./event.controller";
import { authMiddleware } from "../../middlewares/auth.middleware";

const eventRouter = Router();

eventRouter.post(
  "/",
  authMiddleware.verifyToken,
  authMiddleware.authorizedRoles("organizer"),
  eventController.createEvent,
);

eventRouter.get("/", eventController.getAllEvents);
eventRouter.get("/:id", eventController.getEventById);
eventRouter.patch(
  "/:id",
  authMiddleware.verifyToken,
  eventController.updateEvent,
);

eventRouter.delete(
  "/:id",
  authMiddleware.verifyToken,
  eventController.deleteEvent,
);

export default eventRouter;
