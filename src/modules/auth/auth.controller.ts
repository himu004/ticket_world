import { RequestHandler } from "express";
import { authService } from "./auth.service";
import { authValidation } from "./auth.validation";

const signup: RequestHandler = async (req, res, next) => {
  try {
    const payload = authValidation.validateSignup(req.body || {});
    const result = await authService.signup(payload);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const authController = { signup };
