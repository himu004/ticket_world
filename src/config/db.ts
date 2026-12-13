import pg from "pg";
import config from "./index";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: config.database_url,
});
