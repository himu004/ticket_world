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

const getAllEvents: RequestHandler = async (req, res, next) => {
  try {
    let search: string | undefined = undefined;
    if (
      typeof req.query.search === "string" &&
      req.query.search.trim() !== ""
    ) {
      search = req.query.search.trim();
    }

    const result = await eventService.getAllEvents(search);

    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const eventController = {
  createEvent,
  getAllEvents,
};
