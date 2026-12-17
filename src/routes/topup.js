import express from "express";
import {
  emptyRequest,
  httpStatus,
  internalServerError,
  smsContent,
} from "../config/constants.js";
import { authMiddleware } from "../config/middleware.js";
import { sendSMS } from "../services/alerts/sms.js";
import {
  updateTopup,
  getActiveTopup,
} from "../services/db/repository/topup.js";

const router = express.Router();
router
  .route("/topup")
  .get(authMiddleware, async (_req, res) => {
    try {
      const activeTopup = await getActiveTopup();
      if (!activeTopup) {
        return res
          .status(httpStatus.NOT_FOUND)
          .json({ message: "No active topup found", data: null });
      }

      res
        .status(httpStatus.OK)
        .json({ message: "Active topup found", data: activeTopup });
    } catch (_error) {
      res.status(httpStatus.INTERNAL_SERVER_ERROR).send(internalServerError);
    }
  })
  .put(authMiddleware, async (req, res) => {
    const results = req.body;

    if (
      results === undefined ||
      results === null ||
      results.id === undefined ||
      results.id === null ||
      results.status === undefined ||
      results.status === null ||
      results.mikrotikTopupDate === undefined ||
      results.mikrotikTopupDate === null ||
      results.uptimeLimitBeforeTopup === undefined ||
      results.uptimeLimitBeforeTopup === null ||
      results.uptimeLimitAfterTopup === undefined ||
      results.uptimeLimitAfterTopup === null
    ) {
      return res.status(httpStatus.BAD_REQUEST).json({ message: emptyRequest });
    }

    try {
      const data = await updateTopup(results);
      await sendSMS(data, smsContent.topup);
      res.status(httpStatus.ACCEPTED).json({ message: "Topup updated" });
    } catch (_error) {
      res.status(httpStatus.INTERNAL_SERVER_ERROR).send(internalServerError);
    }
  });

export { router as topupRouter };
