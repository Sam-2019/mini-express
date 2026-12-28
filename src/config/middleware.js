import { forbidden, httpStatus, unauthorized } from "./constants.js";
import { config } from "./index.js";

export const authMiddleware = (req, res, next) => {
  const authorization = req.headers.authorization;
  const AUTHORIZATION = config.authorization.bearer;

  if (!authorization || authorization === "null" || authorization === "undefined") {
    return res.status(httpStatus.UNAUTHORIZED).json({ message: unauthorized });
  }

  const match = /^Bearer ([A-Za-z0-9+/]+={0,2})$/.exec(authorization);
  if (!match) {
    return res.status(httpStatus.UNAUTHORIZED).json({ message: unauthorized });
  }

  const token = match[1];
  const decoded = Buffer.from(token, "base64").toString("utf8");
  if (Buffer.from(decoded, "utf8").toString("base64") !== token || decoded !== AUTHORIZATION) {
    return res.status(httpStatus.FORBIDDEN).json({ message: forbidden });
  }

  next();
};
