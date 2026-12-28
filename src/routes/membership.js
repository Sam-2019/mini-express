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

export const isValidMembershipUpdate = (results) =>
  results !== null &&
  typeof results === "object" &&
  results.id != null &&
  results.profileCreated != null &&
  results.mktID != null &&
  results.registrationType != null;

const createMembershipRouter = ({
  sendSMS: sendSms = sendSMS,
  getUnprovisionMember: getUnprovision = getUnprovisionMember,
  updateMembership: update = updateMembership,
  findCustomerSale: findSale = findCustomerSale,
} = {}) => {
  const router = express.Router();

  router
    .route("/membership")
    .get(authMiddleware, async (_req, res) => {
      try {
        const unprovisionedMember = await getUnprovision();
        if (!unprovisionedMember) {
          return res
            .status(httpStatus.NOT_FOUND)
            .json({ message: "No unprovisionedMember found", data: null });
        }

        const getSale = await findSale(unprovisionedMember);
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

      if (!isValidMembershipUpdate(results)) {
        return res
          .status(httpStatus.BAD_REQUEST)
          .json({ message: emptyRequest });
      }

      try {
        const data = await update(results);
        if (!data) {
          return res
            .status(httpStatus.NOT_FOUND)
            .json({ message: "Membership not found" });
        }
        if (results.registrationType === registration) {
          await sendSms(data, smsContent.registration);
        } else {
          await sendSms(
            data,
            `${smsContent.guest} Username: ${data?.credentials?.userName} | Password: ${data?.credentials?.password}.`,
          );
        }
        res.status(httpStatus.ACCEPTED).json({ message: "Membership updated" });
      } catch (_error) {
        res.status(httpStatus.INTERNAL_SERVER_ERROR).send(internalServerError);
      }
    });

  return router;
};

const membershipRouter = createMembershipRouter();
export { createMembershipRouter, membershipRouter };
