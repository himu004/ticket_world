
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";
import cors from "cors";

// src/utils/AppError.ts
var AppError = class extends Error {
  statusCode;
  errors;
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    if (errors) {
      this.errors = errors;
    }
  }
};
var AppError_default = AppError;

// src/middlewares/globalErrorHandler.ts
var globalErrorHandler = (err, req, res, next) => {
  let statusCode = 500;
  let message = "Internal Server Error";
  let errors = void 0;
  if (err instanceof AppError_default) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON body";
  } else if (err.code === "23505") {
    statusCode = 409;
    message = "Email already registered";
  } else if (err.code === "23514" || err.code === "22P02") {
    statusCode = 400;
    message = "Invalid input data";
  } else {
    console.error(err);
  }
  res.status(statusCode).json({
    success: false,
    message,
    ...errors ? { errors } : {}
  });
};
var globalErrorHandler_default = globalErrorHandler;

// src/modules/auth/auth.routes.ts
import { Router } from "express";

// src/config/db.ts
import pg from "pg";

// src/config/index.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.join(process.cwd(), ".env") });
var config = {
  port: process.env.PORT || 5e3,
  database_url: process.env.DATABASE_URL,
  jwt_secret: process.env.JWT_SECRET,
  jwt_expires_in: process.env.JWT_EXPIRES_IN || "7d"
};
var config_default = config;

// src/config/db.ts
var { Pool } = pg;
var pool = new Pool({
  connectionString: config_default.database_url
});

// src/utils/jwtHelpers.ts
import jwt from "jsonwebtoken";
var generateToken = (payload) => {
  return jwt.sign(payload, config_default.jwt_secret, {
    expiresIn: config_default.jwt_expires_in
  });
};
var verifyToken = (token) => {
  return jwt.verify(token, config_default.jwt_secret);
};
var jwtHelpers = { generateToken, verifyToken };

// src/utils/passwordHelpers.ts
import bcrypt from "bcrypt";
var hashPassword = async (plainPassword) => {
  return await bcrypt.hash(plainPassword, 10);
};
var compareHash = async (plainPassword, hashedPassword) => {
  return await bcrypt.compare(plainPassword, hashedPassword);
};
var passwordHelpers = {
  hashPassword,
  compareHash
};

// src/modules/auth/auth.service.ts
var signup = async (payload) => {
  const { name, email, password, role } = payload;
  const existing = await pool.query("SELECT id FROM users WHERE email = $1", [
    email
  ]);
  if (existing.rows.length > 0) {
    throw new AppError_default(409, "Email already registered");
  }
  const hashedPassword = await passwordHelpers.hashPassword(password);
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role]
  );
  return result.rows[0];
};
var login = async (payload) => {
  const { email, password } = payload;
  const result = await pool.query(
    "SELECT * FROM users WHERE email = $1",
    [email]
  );
  const user = result.rows[0];
  if (!user) {
    throw new AppError_default(401, "Invalid email or password");
  }
  const isPasswordMatched = await passwordHelpers.compareHash(
    password,
    user.password
  );
  if (!isPasswordMatched) {
    throw new AppError_default(401, "Invalid email or password");
  }
  const token = jwtHelpers.generateToken({ id: user.id, role: user.role });
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  };
};
var authService = {
  signup,
  login
};

// src/modules/auth/auth.validation.ts
var isNonEmptyString = (value) => {
  return typeof value === "string" && value.trim().length > 0;
};
var isValidEmail = (value) => {
  return typeof value === "string" && /^\S+@\S+\.\S+$/.test(value);
};
var validateSignup = (body) => {
  const errors = [];
  if (!isNonEmptyString(body.name)) {
    errors.push({ field: "name", message: "Name is required" });
  }
  if (!isValidEmail(body.email)) {
    errors.push({ field: "email", message: "A valid email is required" });
  }
  if (!isNonEmptyString(body.password)) {
    errors.push({ field: "password", message: "Password is required" });
  }
  if (body.role !== void 0 && body.role !== "attendee" && body.role !== "organizer") {
    errors.push({
      field: "role",
      message: "Role must be attendee or organizer"
    });
  }
  if (errors.length > 0) {
    throw new AppError_default(400, "Validation Error", errors);
  }
  return {
    name: body.name.trim(),
    email: body.email.trim(),
    password: body.password,
    role: body.role || "attendee"
  };
};
var validateLogin = (body) => {
  const errors = [];
  if (!isValidEmail(body.email)) {
    errors.push({ field: "email", message: "A valid email is required" });
  }
  if (!isNonEmptyString(body.password)) {
    errors.push({ field: "password", message: "Password is required" });
  }
  if (errors.length > 0) {
    throw new AppError_default(400, "Validation Error", errors);
  }
  return {
    email: body.email.trim(),
    password: body.password
  };
};
var authValidation = { validateSignup, validateLogin };

// src/modules/auth/auth.controller.ts
var signup2 = async (req, res, next) => {
  try {
    const payload = authValidation.validateSignup(req.body || {});
    const result = await authService.signup(payload);
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var login2 = async (req, res, next) => {
  try {
    const payload = authValidation.validateLogin(req.body || {});
    const result = await authService.login(payload);
    res.status(200).json({
      success: true,
      message: "Login successful",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var authController = { signup: signup2, login: login2 };

// src/modules/auth/auth.routes.ts
var authRouter = Router();
authRouter.post("/signup", authController.signup);
authRouter.post("/login", authController.login);
var auth_routes_default = authRouter;

// src/modules/events/event.routes.ts
import { Router as Router2 } from "express";

// src/modules/events/event.service.ts
var createEvent = async (payload, organizerId) => {
  const { title, description, category, date, location, total_seats, price } = payload;
  const result = await pool.query(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizerId
    ]
  );
  return result.rows[0];
};
var getAllEvents = async (search) => {
  let sql = `SELECT * FROM events ORDER BY created_at DESC, id DESC`;
  let params = [];
  if (search) {
    sql = `SELECT * FROM events
           WHERE title ILIKE $1 OR description ILIKE $1
           ORDER BY created_at DESC, id DESC`;
    params = [`%${search}%`];
  }
  const result = await pool.query(sql, params);
  return result.rows;
};
var getEventById = async (id) => {
  const result = await pool.query(
    `SELECT e.*,
            u.name AS organizer_name,
            u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id]
  );
  const row = result.rows[0];
  if (!row) {
    throw new AppError_default(404, "Event not found");
  }
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email
    },
    created_at: row.created_at,
    updated_at: row.updated_at
  };
};
var findOwnEvent = async (id, userId) => {
  const result = await pool.query(
    "SELECT * FROM events WHERE id = $1",
    [id]
  );
  const event = result.rows[0];
  if (!event) {
    throw new AppError_default(404, "Event not found");
  }
  if (event.organizer_id !== userId) {
    throw new AppError_default(
      403,
      "Forbidden: you are not the organizer of this event"
    );
  }
  return event;
};
var countSoldTickets = async (eventId) => {
  const result = await pool.query(
    `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
     FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId]
  );
  return Number(result.rows[0].sold);
};
var updateEvent = async (id, userId, payload) => {
  await findOwnEvent(id, userId);
  const setParts = [];
  const values = [];
  const fields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price"
  ];
  for (const field of fields) {
    if (payload[field] !== void 0) {
      values.push(payload[field]);
      setParts.push(`${field} = $${values.length}`);
    }
  }
  if (payload.total_seats !== void 0) {
    const sold = await countSoldTickets(id);
    const newAvailableSeats = payload.total_seats - sold;
    if (newAvailableSeats < 0) {
      throw new AppError_default(
        400,
        `total_seats cannot be lower than tickets already sold (${sold})`
      );
    }
    values.push(newAvailableSeats);
    setParts.push(`available_seats = $${values.length}`);
  }
  setParts.push("updated_at = NOW()");
  values.push(id);
  const result = await pool.query(
    `UPDATE events SET ${setParts.join(", ")} WHERE id = $${values.length} RETURNING *`,
    values
  );
  return result.rows[0];
};
var deleteEvent = async (id, userId) => {
  await findOwnEvent(id, userId);
  const result = await pool.query(
    `SELECT COUNT(*) AS total
     FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'`,
    [id]
  );
  if (Number(result.rows[0].total) > 0) {
    throw new AppError_default(
      400,
      "Cannot delete an event that has confirmed bookings"
    );
  }
  await pool.query("DELETE FROM events WHERE id = $1", [id]);
  return null;
};
var eventService = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent
};

// src/modules/events/event.validation.ts
var isNonEmptyString2 = (value) => {
  return typeof value === "string" && value.trim().length > 0;
};
var isValidDate = (value) => {
  if (typeof value !== "string" || value.trim() === "") {
    return false;
  }
  return !isNaN(new Date(value).getTime());
};
var isValidSeats = (value) => {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
};
var isValidPrice = (value) => {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
};
var checkField = (field, value, errors) => {
  if (field === "title" || field === "description" || field === "category" || field === "location") {
    if (!isNonEmptyString2(value)) {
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
        message: "total_seats must be an integer greater than 0"
      });
    }
  } else if (field === "price") {
    if (!isValidPrice(value)) {
      errors.push({ field, message: "price must be a number 0 or greater" });
    }
  }
};
var allowedFields = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price"
];
var validateCreateEvent = (body) => {
  const errors = [];
  for (const field of allowedFields) {
    checkField(field, body[field], errors);
  }
  if (errors.length > 0) {
    throw new AppError_default(400, "Validation Error", errors);
  }
  return {
    title: body.title,
    description: body.description,
    category: body.category,
    date: body.date,
    location: body.location,
    total_seats: body.total_seats,
    price: body.price
  };
};
var validateUpdateEvent = (body) => {
  const errors = [];
  const payload = {};
  for (const field of allowedFields) {
    if (body[field] !== void 0) {
      checkField(field, body[field], errors);
      payload[field] = body[field];
    }
  }
  if (errors.length > 0) {
    throw new AppError_default(400, "Validation Error", errors);
  }
  if (Object.keys(payload).length === 0) {
    throw new AppError_default(400, "Validation Error", [
      { field: "body", message: "At least one field is required to update" }
    ]);
  }
  return payload;
};
var eventValidation = { validateCreateEvent, validateUpdateEvent };

// src/utils/parseId.ts
var parseId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError_default(400, "Invalid id");
  }
  return id;
};
var parseId_default = parseId;

// src/modules/events/event.controller.ts
var createEvent2 = async (req, res, next) => {
  try {
    const payload = eventValidation.validateCreateEvent(req.body || {});
    const result = await eventService.createEvent(payload, req.user.id);
    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var getAllEvents2 = async (req, res, next) => {
  try {
    let search = void 0;
    if (typeof req.query.search === "string" && req.query.search.trim() !== "") {
      search = req.query.search.trim();
    }
    const result = await eventService.getAllEvents(search);
    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var getEventById2 = async (req, res, next) => {
  try {
    const id = parseId_default(req.params.id);
    const result = await eventService.getEventById(id);
    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var updateEvent2 = async (req, res, next) => {
  try {
    const id = parseId_default(req.params.id);
    const payload = eventValidation.validateUpdateEvent(req.body || {});
    const result = await eventService.updateEvent(id, req.user.id, payload);
    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var deleteEvent2 = async (req, res, next) => {
  try {
    const id = parseId_default(req.params.id);
    await eventService.deleteEvent(id, req.user.id);
    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null
    });
  } catch (error) {
    next(error);
  }
};
var eventController = {
  createEvent: createEvent2,
  getAllEvents: getAllEvents2,
  getEventById: getEventById2,
  updateEvent: updateEvent2,
  deleteEvent: deleteEvent2
};

// src/middlewares/auth.middleware.ts
var verifyToken2 = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    throw new AppError_default(401, "Unauthorized: token not found");
  }
  let token = authHeader;
  if (authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7);
  }
  token = token.trim();
  if (!token) {
    throw new AppError_default(401, "Unauthorized: token not found");
  }
  let decoded;
  try {
    decoded = jwtHelpers.verifyToken(token);
  } catch {
    throw new AppError_default(401, "Unauthorized: invalid or expired token");
  }
  if (typeof decoded === "string" || !decoded.id || !decoded.role) {
    throw new AppError_default(401, "Unauthorized: invalid token");
  }
  req.user = {
    id: Number(decoded.id),
    role: String(decoded.role)
  };
  next();
};
var authorizedRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError_default(403, "Forbidden: you don't have access");
    }
    next();
  };
};
var authMiddleware = { verifyToken: verifyToken2, authorizedRoles };

// src/modules/events/event.routes.ts
var eventRouter = Router2();
eventRouter.post(
  "/",
  authMiddleware.verifyToken,
  authMiddleware.authorizedRoles("organizer"),
  eventController.createEvent
);
eventRouter.get("/", eventController.getAllEvents);
eventRouter.get("/:id", eventController.getEventById);
eventRouter.patch(
  "/:id",
  authMiddleware.verifyToken,
  eventController.updateEvent
);
eventRouter.delete(
  "/:id",
  authMiddleware.verifyToken,
  eventController.deleteEvent
);
var event_routes_default = eventRouter;

// src/modules/bookings/booking.routes.ts
import { Router as Router3 } from "express";

// src/modules/bookings/booking.service.ts
var createBooking = async (payload, userId) => {
  const { event_id, tickets_booked } = payload;
  const eventResult = await pool.query(
    "SELECT * FROM events WHERE id = $1",
    [event_id]
  );
  const event = eventResult.rows[0];
  if (!event) {
    throw new AppError_default(404, "Event not found");
  }
  if (event.organizer_id === userId) {
    throw new AppError_default(
      403,
      "Organizers cannot book tickets for their own events"
    );
  }
  if (new Date(event.date).getTime() < Date.now()) {
    throw new AppError_default(
      400,
      "Cannot book tickets for an event that has already passed"
    );
  }
  if (event.available_seats < tickets_booked) {
    throw new AppError_default(400, "Insufficient available seats for this event");
  }
  const totalPrice = (Number(event.price) * tickets_booked).toFixed(2);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const seatResult = await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1, updated_at = NOW()
       WHERE id = $2 AND available_seats >= $1
       RETURNING id`,
      [tickets_booked, event_id]
    );
    if (seatResult.rows.length === 0) {
      throw new AppError_default(400, "Insufficient available seats for this event");
    }
    const bookingResult = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING *`,
      [event_id, userId, tickets_booked, totalPrice]
    );
    await client.query("COMMIT");
    return bookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var getMyBookings = async (userId) => {
  const result = await pool.query(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title AS event_title,
            e.date AS event_date, e.location AS event_location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [userId]
  );
  const bookings = [];
  for (const row of result.rows) {
    bookings.push({
      id: row.id,
      event: {
        id: row.event_id,
        title: row.event_title,
        date: row.event_date,
        location: row.event_location
      },
      tickets_booked: row.tickets_booked,
      total_price: row.total_price,
      status: row.status,
      created_at: row.created_at
    });
  }
  return bookings;
};
var cancelBooking = async (bookingId, userId) => {
  const bookingResult = await pool.query(
    "SELECT * FROM bookings WHERE id = $1",
    [bookingId]
  );
  const booking = bookingResult.rows[0];
  if (!booking) {
    throw new AppError_default(404, "Booking not found");
  }
  if (booking.attendee_id !== userId) {
    throw new AppError_default(403, "Forbidden: this booking belongs to another user");
  }
  if (booking.status === "cancelled") {
    throw new AppError_default(409, "Booking is already cancelled");
  }
  const eventResult = await pool.query(
    "SELECT date FROM events WHERE id = $1",
    [booking.event_id]
  );
  const event = eventResult.rows[0];
  if (event && new Date(event.date).getTime() < Date.now()) {
    throw new AppError_default(
      400,
      "Cannot cancel a booking after the event has started"
    );
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const updated = await client.query(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1 AND status = 'confirmed'
       RETURNING *`,
      [bookingId]
    );
    const cancelledBooking = updated.rows[0];
    if (!cancelledBooking) {
      throw new AppError_default(409, "Booking is already cancelled");
    }
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1, updated_at = NOW()
       WHERE id = $2`,
      [cancelledBooking.tickets_booked, cancelledBooking.event_id]
    );
    await client.query("COMMIT");
    return cancelledBooking;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var bookingService = {
  createBooking,
  getMyBookings,
  cancelBooking
};

// src/modules/bookings/booking.validation.ts
var isPositiveInteger = (value) => {
  return typeof value === "number" && Number.isInteger(value) && value >= 1;
};
var validateCreateBooking = (body) => {
  const errors = [];
  if (!isPositiveInteger(body.event_id)) {
    errors.push({
      field: "event_id",
      message: "event_id must be a positive integer"
    });
  }
  if (!isPositiveInteger(body.tickets_booked)) {
    errors.push({ field: "tickets_booked", message: "Must be at least 1" });
  }
  if (errors.length > 0) {
    throw new AppError_default(400, "Validation Error", errors);
  }
  return {
    event_id: body.event_id,
    tickets_booked: body.tickets_booked
  };
};
var bookingValidation = { validateCreateBooking };

// src/modules/bookings/booking.controller.ts
var createBooking2 = async (req, res, next) => {
  try {
    const payload = bookingValidation.validateCreateBooking(req.body || {});
    const result = await bookingService.createBooking(payload, req.user.id);
    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var getMyBookings2 = async (req, res, next) => {
  try {
    const result = await bookingService.getMyBookings(req.user.id);
    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var cancelBooking2 = async (req, res, next) => {
  try {
    const id = parseId_default(req.params.id);
    const result = await bookingService.cancelBooking(id, req.user.id);
    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var bookingController = {
  createBooking: createBooking2,
  getMyBookings: getMyBookings2,
  cancelBooking: cancelBooking2
};

// src/modules/bookings/booking.routes.ts
var bookingRouter = Router3();
bookingRouter.post(
  "/",
  authMiddleware.verifyToken,
  authMiddleware.authorizedRoles("attendee", "organizer"),
  bookingController.createBooking
);
bookingRouter.get(
  "/",
  authMiddleware.verifyToken,
  bookingController.getMyBookings
);
bookingRouter.patch(
  "/:id/cancel",
  authMiddleware.verifyToken,
  bookingController.cancelBooking
);
var booking_routes_default = bookingRouter;

// src/app.ts
var app = express();
app.use(cors());
app.use(express.json());
app.use("/api/v1/auth", auth_routes_default);
app.use("/api/v1/events", event_routes_default);
app.use("/api/v1/bookings", booking_routes_default);
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Ticket World server is running",
    data: null
  });
});
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found - ${req.originalUrl}`
  });
});
app.use(globalErrorHandler_default);
var app_default = app;

// src/config/initdb.schema.ts
var createTableQuery = `
    CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        email VARCHAR(150) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS events (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        category VARCHAR(100) NOT NULL,
        date TIMESTAMPTZ NOT NULL,
        location VARCHAR(255) NOT NULL,
        total_seats INT NOT NULL CHECK (total_seats > 0),
        available_seats INT NOT NULL CHECK (available_seats >= 0 AND available_seats <= total_seats),
        price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
        organizer_id INT NOT NULL REFERENCES users(id),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        attendee_id INT NOT NULL REFERENCES users(id),
        tickets_booked INT NOT NULL CHECK (tickets_booked > 0),
        total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
        status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
`;
var initDatabase = async () => {
  await pool.query(createTableQuery);
  console.log("Database table created");
};

// src/server.ts
var startServer = async () => {
  try {
    const time = await pool.query("SELECT NOW()");
    console.log("Database connected successfully at:", time.rows[0].now);
    await initDatabase();
    app_default.listen(config_default.port, () => {
      console.log(`Server listening on PORT: ${config_default.port}`);
    });
  } catch (error) {
    console.error("Failed to start server", error);
  }
};
startServer();
var server_default = app_default;
export {
  server_default as default
};
//# sourceMappingURL=server.js.map