import express from "express";
import { membershipRouter } from "./membership.js";
import { topupRouter } from "./topup.js";

const apiRouter = express.Router();
apiRouter.use(topupRouter);
apiRouter.use(membershipRouter);

export default apiRouter;
