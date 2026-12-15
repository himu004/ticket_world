import { RequestHandler } from "express";
import { eventService } from "./event.service";
import { eventValidation } from "./event.validation";
import parseId from "../../utils/parseId";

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

const getEventById: RequestHandler = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const result = await eventService.getEventById(id);

    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const updateEvent: RequestHandler = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const payload = eventValidation.validateUpdateEvent(req.body || {});
    const result = await eventService.updateEvent(id, req.user!.id, payload);

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const deleteEvent: RequestHandler = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    await eventService.deleteEvent(id, req.user!.id);

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

export const eventController = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
