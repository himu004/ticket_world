import express from "express";
import cors from "cors";
import globalErrorHandler from "./middlewares/globalErrorHandler";
const app = express();

app.use(cors());
app.use(express.json());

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
