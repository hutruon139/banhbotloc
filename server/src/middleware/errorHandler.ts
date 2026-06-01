import { ErrorRequestHandler } from "express";
import { Prisma } from "@prisma/client";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2025") {
      return res.status(404).json({ error: "Resource not found." });
    }
    if (err.code === "P2002") {
      return res.status(409).json({ error: "Resource already exists." });
    }
    return res.status(400).json({ error: err.message });
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    return res.status(400).json({ error: "Invalid request payload." });
  }

  res.status(500).json({ error: "Internal server error." });
};
