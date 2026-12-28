import cors from "cors";
import express from "express";
import path from "path";
import { __dirname } from "./src/config/constants.js";
import { config } from "./src/config/index.js";
import router from "./src/routes/index.js";
import { connectDB } from "./src/services/db/index.js";
import { ping } from "./src/services/pinger.js";

export const createApp = ({
  router = defaultRouter,
  staticDir = path.join(__dirname, "/public"),
} = {}) => {
  const app = express();
  app.use(
    cors({
      origin: "*",
      methods: ["GET", "POST", "PUT"],
    }),
  );
  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));
  app.use("/", router);
  app.disable("x-powered-by");
  app.use(express.static(staticDir));
  return app;
};

const defaultRouter = router;

export async function start(options = {}) {
  const app = options.app ?? createApp();
  const port = options.port ?? (config.server.port || 4000);
  const connect = options.connect ?? connectDB;
  const runPing = options.runPing ?? ping;
  const listen =
    options.listen ??
    ((server, selectedPort, callback) => server.listen(selectedPort, callback));
  await connect();
  runPing();
  return listen(app, port, () => {
    console.log(`Server is running on port ${port}`);
  });
}

export const runMain = (isMain = import.meta.main, startApp = start) =>
  isMain ? startApp() : undefined;

await runMain();
