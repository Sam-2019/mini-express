import { describe, expect, test } from "bun:test";
import express from "express";
import { config } from "../src/config/index.js";
import { authMiddleware } from "../src/config/middleware.js";
import { registration, registrationGuest } from "../src/config/constants.js";
import { createMembershipRouter } from "../src/routes/membership.js";
import { createTopupRouter } from "../src/routes/topup.js";
import rootRouter, { createRootRouter } from "../src/routes/index.js";
import Membership from "../src/services/db/modelsXschema/membership.js";
import Sale from "../src/services/db/modelsXschema/sale.js";
import Sms from "../src/services/db/modelsXschema/sms.js";
import Topup from "../src/services/db/modelsXschema/topup.js";
import * as memberships from "../src/services/db/repository/membership.js";
import * as sales from "../src/services/db/repository/sale.js";
import * as smsRepo from "../src/services/db/repository/sms.js";
import * as topups from "../src/services/db/repository/topup.js";
import { connectDB, disconnectDB } from "../src/services/db/index.js";
import { sendSMS } from "../src/services/alerts/sms.js";
import { ntfy } from "../src/services/alerts/ntfy.js";
import { ping, pingServer, pinger } from "../src/services/pinger.js";
import { createApp, runMain, start } from "../index.js";
import { request } from "./request.js";

const validMember = {
  id: "m1",
  profileCreated: true,
  mktID: "mk",
  registrationType: registration,
};
const validTopup = {
  id: "t1",
  status: "active",
  mikrotikTopupDate: "today",
  uptimeLimitBeforeTopup: "1h",
  uptimeLimitAfterTopup: "2h",
};

describe("route outcomes", () => {
  test("membership GET success and each missing/error result", async () => {
    let member = { email: "a" },
      sale = { registrationType: registration };
    const router = createMembershipRouter({
      getUnprovisionMember: async () => member,
      findCustomerSale: async () => sale,
    });
    expect((await request(router, "GET", "/membership")).status).toBe(200);
    member = null;
    expect((await request(router, "GET", "/membership")).status).toBe(404);
    member = { email: "a" };
    sale = null;
    expect((await request(router, "GET", "/membership")).status).toBe(404);
    const failure = createMembershipRouter({
      getUnprovisionMember: async () => {
        throw Error();
      },
    });
    expect((await request(failure, "GET", "/membership")).status).toBe(500);
  });
  test("membership PUT validation, missing record, SMS modes and error", async () => {
    let data = { credentials: { userName: "guest", password: "pw" } };
    const sent = [];
    let router = createMembershipRouter({
      updateMembership: async () => data,
      sendSMS: async (...args) => sent.push(args),
    });
    expect((await request(router, "PUT", "/membership", {})).status).toBe(400);
    expect(
      (await request(router, "PUT", "/membership", validMember)).status,
    ).toBe(202);
    expect(sent[0][1]).toContain("profile is now active");
    expect(
      (
        await request(router, "PUT", "/membership", {
          ...validMember,
          registrationType: registrationGuest,
        })
      ).status,
    ).toBe(202);
    expect(sent[1][1]).toContain("Username: guest");
    data = null;
    expect(
      (await request(router, "PUT", "/membership", validMember)).status,
    ).toBe(404);
    router = createMembershipRouter({
      updateMembership: async () => {
        throw Error();
      },
    });
    expect(
      (await request(router, "PUT", "/membership", validMember)).status,
    ).toBe(500);
  });
  test("topup GET and PUT outcomes", async () => {
    let data = { status: "active" };
    let router = createTopupRouter({
      getActiveTopup: async () => data,
      updateTopup: async () => data,
      sendSMS: async () => {},
    });
    expect((await request(router, "GET", "/topup")).status).toBe(200);
    data = null;
    expect((await request(router, "GET", "/topup")).status).toBe(404);
    data = { status: "active" };
    expect((await request(router, "PUT", "/topup", {})).status).toBe(400);
    expect((await request(router, "PUT", "/topup", validTopup)).status).toBe(
      202,
    );
    data = null;
    expect((await request(router, "PUT", "/topup", validTopup)).status).toBe(
      404,
    );
    router = createTopupRouter({
      getActiveTopup: async () => {
        throw Error();
      },
      updateTopup: async () => {
        throw Error();
      },
    });
    expect((await request(router, "GET", "/topup")).status).toBe(500);
    expect((await request(router, "PUT", "/topup", validTopup)).status).toBe(
      500,
    );
  });
});

describe("repositories", () => {
  test("exercises membership, sale, SMS and topup queries and updates", async () => {
    const original = {};
    for (const [model, keys] of [
      [Membership, ["find", "findOne", "create", "findByIdAndUpdate"]],
      [Sale, ["find", "findOne", "create", "where"]],
      [Sms, ["find", "findOne", "create"]],
      [Topup, ["find", "findOne", "create", "findByIdAndUpdate"]],
    ])
      for (const key of keys)
        original[`${model.modelName}.${key}`] = model[key];
    const query = {
      lean: async () => ({}),
      sort() {
        return this;
      },
      gte() {
        return this;
      },
      lte() {
        return this;
      },
      where() {
        return this;
      },
    };
    let membershipUpdate,
      topupUpdate,
      activeMembershipQuery = [],
      activeTopupQuery;
    for (const model of [Membership, Sale, Sms, Topup]) {
      model.find = () => query;
      model.findOne = () => query;
      model.create = async () => ({});
      model.findByIdAndUpdate = () => query;
    }
    Membership.findOne = (filter) => {
      activeMembershipQuery.push(filter);
      return query;
    };
    Membership.findByIdAndUpdate = (id, update, options) => {
      membershipUpdate = { id, update, options };
      return query;
    };
    Topup.findOne = (filter) => {
      activeTopupQuery = filter;
      return query;
    };
    Topup.findByIdAndUpdate = (id, update, options) => {
      topupUpdate = { id, update, options };
      return query;
    };
    Sale.where = () => query;
    try {
      await Promise.all([
        memberships.getMemberships(),
        memberships.getMember({ userName: "u" }),
        memberships.getMember(),
        memberships.addMembership({}),
        memberships.updateMembership({
          id: "1",
          profileCreated: true,
          mktID: "m",
          registrationType: registration,
        }),
        memberships.getActiveMember(),
        memberships.getDisabledMember(),
        memberships.getUnprovisionMember(),
      ]);
      await Promise.all([
        sales.getSales(),
        sales.addSale({}),
        sales.findSale({ clientReference: "x" }),
        sales.findSale(),
        sales.findCustomerSale({}),
        sales.findCustomerSale(),
        sales.findNewCustomerSale({}),
        sales.findGuestCustomerSale(),
        sales.yesterdaySales(),
        sales.todaySales(),
      ]);
      await Promise.all([
        smsRepo.getSms(),
        smsRepo.addSms({}),
        smsRepo.findSms("1"),
      ]);
      await Promise.all([
        topups.getTopups(),
        topups.addTopup({}),
        topups.updateTopup({
          id: "t1",
          status: "active",
          mikrotikTopupDate: "today",
          uptimeLimitBeforeTopup: "1h",
          uptimeLimitAfterTopup: "2h",
        }),
        topups.getActiveTopup(),
      ]);
      expect(membershipUpdate).toEqual({
        id: "1",
        update: {
          mktID: "m",
          profileCreated: true,
          registrationType: registration,
        },
        options: { new: true },
      });
      expect(activeMembershipQuery).toEqual([
        { status: "active" },
        { status: "diasbled" },
        { profileCreated: false, registrationType: registration },
      ]);
      expect(topupUpdate).toEqual({
        id: "t1",
        update: {
          status: "active",
          mikrotikTopupDate: "today",
          uptimeLimitBeforeTopup: "1h",
          uptimeLimitAfterTopup: "2h",
        },
        options: { new: true },
      });
      expect(activeTopupQuery).toEqual({ status: "active" });
    } finally {
      for (const model of [Membership, Sale, Sms, Topup])
        for (const key of [
          "find",
          "findOne",
          "create",
          "findByIdAndUpdate",
          "where",
        ])
          if (original[`${model.modelName}.${key}`])
            model[key] = original[`${model.modelName}.${key}`];
    }
  });
});

test("SMS and ntfy cover configuration, validation, fetch, and error paths", async () => {
  const oldSms = { ...config.sms },
    oldNotify = { ...config.notify },
    oldFetch = globalThis.fetch;
  const originalCreate = Sms.create;
  Sms.create = async () => ({});
  Object.assign(config.sms, {
    senderid: undefined,
    clientid: undefined,
    clientsecret: undefined,
    uri: undefined,
  });
  await sendSMS({}, "hi");
  Object.assign(config.sms, {
    senderid: "s",
    clientid: "c",
    clientsecret: "k",
    uri: "https://example.test",
  });
  await sendSMS({ phoneNumber: "bad", fullName: "A" }, "hi");
  globalThis.fetch = async () => ({ json: async () => ({ ok: true }) });
  await sendSMS({ phoneNumber: "+233201234567", fullName: "A" }, "hi");
  globalThis.fetch = async () => {
    throw Error("offline");
  };
  await sendSMS({ phoneNumber: "+233201234567", fullName: "A" }, "hi");
  Object.assign(config.notify, {
    uri: undefined,
    topic: undefined,
    auth: undefined,
  });
  await ntfy({ payload: "Title: hello" });
  Object.assign(config.notify, {
    uri: "https://example.test",
    topic: "x",
    auth: "a",
  });
  await ntfy({});
  globalThis.fetch = async () => ({ status: 200 });
  await ntfy({ payload: "Title: hello" });
  Object.assign(config.sms, oldSms);
  Object.assign(config.notify, oldNotify);
  globalThis.fetch = oldFetch;
  Sms.create = originalCreate;
});

test("startup, app setup, database connect and disconnect seams", async () => {
  const calls = [];
  const app = createApp({ router: express.Router(), staticDir: "public" });
  expect(app).toBeTruthy();
  await start({
    app,
    port: 1234,
    connect: async () => calls.push("connect"),
    runPing: () => calls.push("ping"),
    listen: (_app, port) => calls.push(port),
  });
  expect(calls).toEqual(["connect", "ping", 1234]);
  await expect(
    start({
      app,
      connect: async () => {
        throw Error("db");
      },
      runPing: () => calls.push("never"),
    }),
  ).rejects.toThrow("db");
  expect(runMain(false, () => calls.push("not-main"))).toBeUndefined();
  await runMain(true, async () => calls.push("main"));
  const live = await start({
    app,
    port: 0,
    connect: async () => {},
    runPing: () => {},
  });
  await new Promise((resolve) => live.once("listening", resolve));
  live.close();
  const mongoose = await import("mongoose");
  const originalConnect = mongoose.default.connect,
    originalClose = mongoose.default.connection.close;
  mongoose.default.connect = async () => {};
  mongoose.default.connection.close = async () => {};
  try {
    await connectDB();
    await disconnectDB();
    mongoose.default.connection.emit("connected");
  } finally {
    mongoose.default.connect = originalConnect;
    mongoose.default.connection.close = originalClose;
  }
});

test("default app serves root, health and not-found routes", async () => {
  expect(createApp()).toBeTruthy();
  expect((await request(rootRouter, "GET", "/")).status).toBe(200);
  expect((await request(rootRouter, "GET", "/healthz")).status).toBe(200);
  expect((await request(rootRouter, "GET", "/missing")).status).toBe(404);
});

test("root and health route file failures use the down page", async () => {
  const router = createRootRouter({
    sendFile: (res, file) => {
      if (file.endsWith("home.html") || file.endsWith("up.html"))
        throw Error("send failed");
      return res.sendFile(file);
    },
  });
  expect((await request(router, "GET", "/")).status).toBe(500);
  expect((await request(router, "GET", "/healthz")).status).toBe(500);
});

test("pinger invokes callbacks and handles fetch outcomes", async () => {
  await pingServer(async () => ({ status: 200 }), "https://example.test");
  await pingServer(async () => {
    throw Error("offline");
  }, "https://example.test");
  let callback;
  pinger(
    async () => {},
    10,
    (fn, timer) => {
      callback = fn;
      expect(timer).toBe(10);
    },
  );
  await callback();
  let started = false;
  ping(
    async () => {
      started = true;
    },
    20,
    (fn) => {
      void fn();
    },
  );
  await Promise.resolve();
  expect(started).toBe(true);
});
