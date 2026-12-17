import express from "express";
import {
  emptyRequest,
  httpStatus,
  internalServerError,
  registration,
  smsContent,
} from "../config/constants.js";
import { authMiddleware } from "../config/middleware.js";
import { sendSMS } from "../services/alerts/sms.js";
import {
  getUnprovisionMember,
  updateMembership,
} from "../services/db/repository/membership.js";
import { findCustomerSale } from "../services/db/repository/sale.js";

const router = express.Router();
router
  .route("/membership")
  .get(authMiddleware, async (_req, res) => {
    try {
      const unprovisionedMember = await getUnprovisionMember();
      if (!unprovisionedMember) {
        return res
          .status(httpStatus.NOT_FOUND)
          .json({ message: "No unprovisionedMember found", data: null });
      }

      const getSale = await findCustomerSale(unprovisionedMember);
      if (!getSale) {
        return res
          .status(httpStatus.NOT_FOUND)
          .json({ message: "No sale found", data: null });
      }

      const saleType = { registrationType: getSale?.registrationType };
      const merged = { ...unprovisionedMember, ...saleType };

      res.status(httpStatus.OK).json({ data: merged });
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
      results.profileCreated === undefined ||
      results.profileCreated === null ||
      results.mktID === undefined ||
      results.registrationType === null ||
      results.registrationType === null
    ) {
      return res.status(httpStatus.BAD_REQUEST).json({ message: emptyRequest });
    }

    try {
      const data = await updateMembership(results);
      if (results.registrationType === registration) {
        await sendSMS(data, smsContent.registration);
      } else {
        await sendSMS(
          data,
          `${smsContent.guest} Username: ${data?.credentials?.userName} | Password: ${data?.credentials?.password}.`,
        );
      }
      res.status(httpStatus.ACCEPTED).json({ message: "Membership updated" });
    } catch (_error) {
      res.status(httpStatus.INTERNAL_SERVER_ERROR).send(internalServerError);
    }
  });

export { router as membershipRouter };
