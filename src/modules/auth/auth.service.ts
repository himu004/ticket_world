import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
import { passwordHelpers } from "../../utils/passwordHelpers";
import { ISignupPayload } from "./auth.interface";

const signup = async (payload: ISignupPayload) => {
  const { name, email, password, role } = payload;

  const existing = await pool.query("SELECT id FROM users WHERE email = $1", [
    email,
  ]);
  if (existing.rows.length > 0) {
    throw new AppError(409, "Email already registered");
  }

  const hashedPassword = await passwordHelpers.hashPassword(password);

  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role],
  );

  return result.rows[0];
};

export const authService = {
  signup,
};
