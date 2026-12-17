import "dotenv/config";

const config = {
  server: {
    port: process.env.PORT,
    uri: process.env.SERVER_URL,
  },
  database: {
    uri: process.env.DB_URL,
    name: process.env.DB_NAME,
  },
  notify: {
    uri: process.env.NTFY_URL,
    topic: process.env.NTFY_TOPIC,
    auth: process.env.NTFY_AUTHORIZATION,
  },
  google: {
    uri: process.env.GOOGLE_SCRIPTS,
  },
  authorization: {
    bearer: process.env.AUTHORIZATION,
  },
  gateway: {
    token: process.env.BASIC_AUTH,
    clientid: process.env.MERCHANT,
    url: process.env.TRANSACTION_STATUS_CHECK_URL,
  },
  sms: {
    uri: process.env.SMS_URL,
    clientid: process.env.SMS_ID,
    senderid: process.env.SENDER_ID,
    clientsecret: process.env.SMS_TOKEN,
  },
};

export { config };
