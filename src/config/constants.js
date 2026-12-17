import path from "path";

const admin = "admin";
const topup = "Top Up";
const hubtel = "hubtel";
const success = "success";
const paystack = "paystack";
const forbidden = "Forbidden";
const assetPath = "./assets/";
const successful = "successful";
const production = "production";
const membership = "Membership";
const __dirname = path.resolve();
const server_up = "server is up";
const development = "development";
const companyName = "PentagonWifi";
const registration = "Registration";
const unauthorized = "Unauthorized";
const server_down = "server is down";
const authorization = "authorization";
const emailExists = "Email already exist";
const componentPath = "src/ui/components/";
const userExists = "Username already exist";
const emptyRequest = "Received with no data";
const registrationGuest = "Guest Registration";
const internalServerError = "Internal Server Error";
const smsContent = {
  topup:
    "Thank you! Your Pentagon WiFi subscription top-up was successful. Enjoy uninterrupted, unlimited browsing.",
  registration:
    "Your Pentagon WiFi profile is now active! 🎉 Use your Student ID as your username to log in and start browsing seamlessly.",
  guest:
    "Your Pentagon WiFi guest access is active! Use these credentials to log in and browse:",
};

const excludeItems = {
  _id: 0,
  regID: 0,
  credentials: 0,
  createdAt: 0,
  updatedAt: 0,
  __v: 0,
};

const excludeItemsRegistrations = {
  _id: 0,
  createdAt: 0,
  updatedAt: 0,
  __v: 0,
};

const httpStatus = {
  OK: 200,
  CREATED: 201,
  ACCEPTED: 202,
  NO_CONTENT: 204,
  FOUND: 302,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500,
};

export {
  __dirname,
  admin,
  assetPath,
  authorization,
  companyName,
  componentPath,
  development,
  emailExists,
  emptyRequest,
  excludeItems,
  excludeItemsRegistrations,
  forbidden,
  httpStatus,
  hubtel,
  internalServerError,
  membership,
  paystack,
  production,
  registration,
  registrationGuest,
  server_down,
  server_up,
  smsContent,
  success,
  successful,
  topup,
  unauthorized,
  userExists,
};
