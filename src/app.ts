import express from "express";
import cors from "cors";
import globalErrorHandler from "./middlewares/globalErrorHandler";
import authRouter from "./modules/auth/auth.routes";
import eventRouter from "./modules/events/event.routes";
import bookingRouter from "./modules/bookings/booking.routes";

const app = express();

app.use(cors());
app.use(express.json());

// Routes below

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Ticket World server is running",
    data: null,
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found - ${req.originalUrl}`,
  });
});

app.use(globalErrorHandler);

export default app;
