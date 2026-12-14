import AppError, { FieldError } from "../../utils/AppError";
import { ILoginPayload, ISignupPayload } from "./auth.interface";

const isNonEmptyString = (value: unknown) => {
  return typeof value === "string" && value.trim().length > 0;
};

const isValidEmail = (value: unknown) => {
  return typeof value === "string" && /^\S+@\S+\.\S+$/.test(value);
};

const validateSignup = (body: any): ISignupPayload => {
  const errors: FieldError[] = [];

  if (!isNonEmptyString(body.name)) {
    errors.push({ field: "name", message: "Name is required" });
  }
  if (!isValidEmail(body.email)) {
    errors.push({ field: "email", message: "A valid email is required" });
  }
  if (!isNonEmptyString(body.password)) {
    errors.push({ field: "password", message: "Password is required" });
  }
  if (
    body.role !== undefined &&
    body.role !== "attendee" &&
    body.role !== "organizer"
  ) {
    errors.push({
      field: "role",
      message: "Role must be attendee or organizer",
    });
  }

  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  return {
    name: body.name.trim(),
    email: body.email.trim(),
    password: body.password,
    role: body.role || "attendee",
  };
};

const validateLogin = (body: any): ILoginPayload => {
  const errors: FieldError[] = [];

  if (!isValidEmail(body.email)) {
    errors.push({ field: "email", message: "A valid email is required" });
  }
  if (!isNonEmptyString(body.password)) {
    errors.push({ field: "password", message: "Password is required" });
  }

  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  return {
    email: body.email.trim(),
    password: body.password,
  };
};

export const authValidation = { validateSignup, validateLogin };
