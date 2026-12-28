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

export const isValidTopupUpdate = (results) =>
  results !== null &&
  typeof results === "object" &&
  results.id != null &&
  results.status != null &&
  results.mikrotikTopupDate != null &&
  results.uptimeLimitBeforeTopup != null &&
  results.uptimeLimitAfterTopup != null;

const createTopupRouter = ({
  sendSMS: sendSms = sendSMS,
  updateTopup: update = updateTopup,
  getActiveTopup: getActive = getActiveTopup,
} = {}) => {
  const router = express.Router();

  router
    .route("/topup")
    .get(authMiddleware, async (_req, res) => {
      try {
        const activeTopup = await getActive();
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

      if (!isValidTopupUpdate(results)) {
        return res
          .status(httpStatus.BAD_REQUEST)
          .json({ message: emptyRequest });
      }

      try {
        const data = await update(results);
        if (!data) {
          return res
            .status(httpStatus.NOT_FOUND)
            .json({ message: "Topup not found" });
        }
        await sendSms(data, smsContent.topup);
        res.status(httpStatus.ACCEPTED).json({ message: "Topup updated" });
      } catch (_error) {
        res.status(httpStatus.INTERNAL_SERVER_ERROR).send(internalServerError);
      }
    });

  return router;
};

const topupRouter = createTopupRouter();
export { createTopupRouter, topupRouter };
