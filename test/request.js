import { createApp } from "../index.js";
import { config } from "../src/config/index.js";
import requestPrototype from "express/lib/request.js";
import responsePrototype from "express/lib/response.js";

export async function request(routerOrApp, method, url, body) {
  const previousBearer = config.authorization.bearer;
  config.authorization.bearer = "test-secret";
  try {
    const app = routerOrApp.handle
      ? routerOrApp
      : createApp({ router: routerOrApp });
    let status = 200;
    let resolveResponse;
    const responsePromise = new Promise((resolve) => {
      resolveResponse = resolve;
    });
    const finish = (payload) => resolveResponse({ status, body: payload });
    const req = Object.assign(Object.create(app.request ?? requestPrototype), {
      app,
      method,
      url,
      originalUrl: url,
      headers: {
        host: "mini-express.test",
        authorization: `Bearer ${Buffer.from("test-secret").toString("base64")}`,
      },
      body,
    });
    const res = Object.assign(
      Object.create(app.response ?? responsePrototype),
      {
        app,
        req,
        locals: {},
        status(code) {
          status = code;
          return this;
        },
        json(payload) {
          finish(payload);
          return this;
        },
        send(payload) {
          finish(payload);
          return this;
        },
        sendFile(file) {
          finish(file);
          return this;
        },
        setHeader() {},
        getHeader() {},
        end(payload) {
          finish(payload);
          return this;
        },
      },
    );
    req.res = res;
    app.handle(req, res, (error) => {
      if (error) resolveResponse({ status: 500, body: error });
    });
    return await responsePromise;
  } finally {
    config.authorization.bearer = previousBearer;
  }
}
