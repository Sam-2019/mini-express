import express from "express";
import path from "path";
import { __dirname, httpStatus } from "../config/constants.js";
import apiRouter from "./api.js";

export const createRootRouter = ({
  sendFile = (res, file) => res.sendFile(file),
} = {}) => {
  const router = express.Router();
  router.get("/", (_req, res) => {
    try {
      sendFile(
        res.status(httpStatus.OK),
        path.join(`${__dirname}/public/home.html`),
      );
    } catch (_error) {
      sendFile(
        res.status(httpStatus.INTERNAL_SERVER_ERROR),
        path.join(`${__dirname}/public/down.html`),
      );
    }
  });

  router.use("/api", apiRouter);

  router.get("/healthz", (_req, res) => {
    try {
      sendFile(
        res.status(httpStatus.OK),
        path.join(`${__dirname}/public/up.html`),
      );
    } catch (_error) {
      sendFile(
        res.status(httpStatus.INTERNAL_SERVER_ERROR),
        path.join(`${__dirname}/public/down.html`),
      );
    }
  });

  router.get("*", (_req, res) => {
    return sendFile(
      res.status(httpStatus.NOT_FOUND),
      path.join(`${__dirname}/public/404.html`),
    );
  });

  return router;
};

export default createRootRouter();
