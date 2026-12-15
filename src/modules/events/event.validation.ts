import AppError, { FieldError } from "../../utils/AppError";
import { ICreateEventPayload, IUpdateEventPayload } from "./event.interface";

const isNonEmptyString = (value: unknown) => {
  return typeof value === "string" && value.trim().length > 0;
};

const isValidDate = (value: unknown) => {
  if (typeof value !== "string" || value.trim() === "") {
    return false;
  }
  return !isNaN(new Date(value).getTime());
};

const isValidSeats = (value: unknown) => {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
};

const isValidPrice = (value: unknown) => {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
};

const checkField = (field: string, value: unknown, errors: FieldError[]) => {
  if (
    field === "title" ||
    field === "description" ||
    field === "category" ||
    field === "location"
  ) {
    if (!isNonEmptyString(value)) {
      errors.push({ field, message: `${field} must be a non-empty string` });
    }
  } else if (field === "date") {
    if (!isValidDate(value)) {
      errors.push({ field, message: "date must be a valid date" });
    }
  } else if (field === "total_seats") {
    if (!isValidSeats(value)) {
      errors.push({
        field,
        message: "total_seats must be an integer greater than 0",
      });
    }
  } else if (field === "price") {
    if (!isValidPrice(value)) {
      errors.push({ field, message: "price must be a number 0 or greater" });
    }
  }
};

const allowedFields = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price",
];

const validateCreateEvent = (body: any): ICreateEventPayload => {
  const errors: FieldError[] = [];

  for (const field of allowedFields) {
    checkField(field, body[field], errors);
  }

  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  return {
    title: body.title,
    description: body.description,
    category: body.category,
    date: body.date,
    location: body.location,
    total_seats: body.total_seats,
    price: body.price,
  };
};

const validateUpdateEvent = (body: any): IUpdateEventPayload => {
  const errors: FieldError[] = [];
  const payload: any = {};

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      checkField(field, body[field], errors);
      payload[field] = body[field];
    }
  }

  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  if (Object.keys(payload).length === 0) {
    throw new AppError(400, "Validation Error", [
      { field: "body", message: "At least one field is required to update" },
    ]);
  }

  return payload;
};

export const eventValidation = { validateCreateEvent, validateUpdateEvent };
