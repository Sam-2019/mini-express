import { config } from "../config/index.js";

async function pingServer(fetcher = fetch, uri = config.server.uri) {
  fetcher(uri)
    .then((response) => {
      console.log("Server is up:", response.status);
    })
    .catch((error) => {
      console.error("Server is down:", error.message);
    });
}

function pinger(
  callback = pingServer,
  timer = 13 * 60 * 1000,
  setIntervalFn = setInterval,
) {
  setIntervalFn(async () => {
    console.log("Pinger running");
    await callback();
  }, timer);
}

const ping = (callback, timer, setIntervalFn) => {
  console.log("Pinger started");
  pinger(callback, timer, setIntervalFn);
};

export { ping, pingServer, pinger };
