import jwt, { SignOptions } from "jsonwebtoken";
import config from "../config";

type TokenPayload = {
  id: number;
  role: string;
};

const generateToken = (payload: TokenPayload) => {
  return jwt.sign(payload, config.jwt_secret, {
    expiresIn: config.jwt_expires_in as SignOptions["expiresIn"],
  });
};

const verifyToken = (token: string) => {
  return jwt.verify(token, config.jwt_secret);
};

export const jwtHelpers = { generateToken, verifyToken };