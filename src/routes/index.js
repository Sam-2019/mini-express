import express from "express";
import path from "path";
import { __dirname, httpStatus } from "../config/constants.js";
import apiRouter from "./api.js";

const router = express.Router();
router.get("/", (_req, res) => {
  try {
    res
      .status(httpStatus.OK)
      .sendFile(path.join(`${__dirname}/public/home.html`));
  } catch (_error) {
    res
      .status(httpStatus.INTERNAL_SERVER_ERROR)
      .sendFile(path.join(`${__dirname}/public/down.html`));
  }
});

router.use("/api", apiRouter);

router.get("/healthz", (_req, res) => {
  try {
    res
      .status(httpStatus.OK)
      .sendFile(path.join(`${__dirname}/public/up.html`));
  } catch (_error) {
    res
      .status(httpStatus.INTERNAL_SERVER_ERROR)
      .sendFile(path.join(`${__dirname}/public/down.html`));
  }
});

router.get("*", (_req, res) => {
  return res
    .status(httpStatus.NOT_FOUND)
    .sendFile(path.join(`${__dirname}/public/404.html`));
});

export default router;
