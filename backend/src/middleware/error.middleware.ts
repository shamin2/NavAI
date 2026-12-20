import type { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.type === "entity.parse.failed") {
    res.status(400).json({
      status: "error",
      message: "Invalid JSON request"
    });

    return;
  }

  if (error.type === "entity.too.large") {
    res.status(413).json({
      status: "error",
      message: "Request body is too large"
    });

    return;
  }

  console.error("Unhandled request error");

  res.status(500).json({
    status: "error",
    message: "An unexpected server error occurred"
  });
};