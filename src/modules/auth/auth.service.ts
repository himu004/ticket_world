import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
import { jwtHelpers } from "../../utils/jwtHelpers";
import { passwordHelpers } from "../../utils/passwordHelpers";
import { ILoginPayload, ISignupPayload, IUser } from "./auth.interface";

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

const login = async (payload: ILoginPayload) => {
  const { email, password } = payload;

  const result = await pool.query<IUser>(
    "SELECT * FROM users WHERE email = $1",
    [email],
  );
  const user = result.rows[0];

  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  const isPasswordMatched = await passwordHelpers.compareHash(
    password,
    user.password,
  );
  if (!isPasswordMatched) {
    throw new AppError(401, "Invalid email or password");
  }

  const token = jwtHelpers.generateToken({ id: user.id, role: user.role });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const authService = {
  signup,
  login,
};
