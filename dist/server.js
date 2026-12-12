
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";
import cors from "cors";
var app = express();
app.use(cors());
app.use(express.json());
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Ticket World server is running",
    data: null
  });
});
var app_default = app;

// src/server.ts
var startServer = async () => {
  try {
    app_default.listen(4e3, () => {
      console.log(`Server listening on PORT: 4000`);
    });
  } catch (error) {
    console.error("Failed to start server", error);
  }
};
startServer();
//# sourceMappingURL=server.js.map