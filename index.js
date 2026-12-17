import bodyParser from "body-parser";
import cors from "cors";
import express, { json } from "express";
import path from "path";
import { __dirname } from "./src/config/constants.js";
import { config } from "./src/config/index.js";
import router from "./src/routes/index.js";
import { connectDB } from "./src/services/db/index.js";
import { ping } from "./src/services/pinger.js";

const port = config.server.port || 4000;
const app = express();
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT"],
  }),
);
await connectDB();

ping();
app.use(json());
app.use("/", router);
app.use(bodyParser.json());
app.disable("x-powered-by");
app.use(bodyParser.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, "/public")));

const start = async () => {
  app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });
};

await start();
