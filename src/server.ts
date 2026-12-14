import app from "./app";
import config from "./config";
import { pool } from "./config/db";
import { initDatabase } from "./config/initdb.schema";

const startServer = async () => {
  try {
    const time = await pool.query("SELECT NOW()");
    console.log("Database connected successfully at:", time.rows[0].now);

    await initDatabase();

    app.listen(config.port, () => {
      console.log(`Server listening on PORT: ${config.port}`);
    });
  } catch (error) {
    console.error("Failed to start server", error);
  }
};

startServer();

export default app;
