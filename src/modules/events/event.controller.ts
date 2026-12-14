import { RequestHandler } from "express";
import { eventService } from "./event.service";
import { eventValidation } from "./event.validation";

const createEvent: RequestHandler = async (req, res, next) => {
  try {
    const payload = eventValidation.validateCreateEvent(req.body || {});
    const result = await eventService.createEvent(payload, req.user!.id);

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const eventController = {
  createEvent,
};