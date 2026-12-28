import { describe, expect, test } from "bun:test";
import express from "express";
import { config } from "../src/config/index.js";
import { registration } from "../src/config/constants.js";
import { createMembershipRouter } from "../src/routes/membership.js";
import { createTopupRouter } from "../src/routes/topup.js";
import { createApp } from "../index.js";
import { request } from "./request.js";

describe("application integration", () => {
  test("loads isolated test configuration", () => {
    expect(process.env.NODE_ENV).toBe("test");
    expect(config.authorization.bearer).toBe("mini-express-test-secret");
    expect(config.database.name).toBe("mini_express_test");
    expect(config.server.port).toBe("0");
  });

  test("routes authenticated API requests through the mounted app", async () => {
    const messages = [];
    const api = express.Router();
    api.use(
      createTopupRouter({
        getActiveTopup: async () => ({ id: "topup-1", status: "active" }),
        updateTopup: async (data) => ({
          ...data,
          phoneNumber: "+233201234567",
        }),
        sendSMS: async (data, content) => messages.push({ data, content }),
      }),
    );
    api.use(
      createMembershipRouter({
        getUnprovisionMember: async () => ({
          id: "member-1",
          email: "test@example.invalid",
        }),
        findCustomerSale: async () => ({ registrationType: registration }),
        updateMembership: async (data) => ({
          ...data,
          fullName: "Test Member",
        }),
        sendSMS: async (data, content) => messages.push({ data, content }),
      }),
    );
    const mountedApi = express.Router();
    mountedApi.use("/api", api);
    const app = createApp({ router: mountedApi });

    const topupResponse = await request(app, "GET", "/api/topup");
    expect(topupResponse.status).toBe(200);
    expect(topupResponse.body).toEqual({
      message: "Active topup found",
      data: { id: "topup-1", status: "active" },
    });

    const memberResponse = await request(app, "GET", "/api/membership");
    expect(memberResponse.status).toBe(200);
    expect(memberResponse.body).toEqual({
      data: {
        id: "member-1",
        email: "test@example.invalid",
        registrationType: registration,
      },
    });

    const updateResponse = await request(app, "PUT", "/api/membership", {
      id: "member-1",
      profileCreated: true,
      mktID: "market-1",
      registrationType: registration,
    });
    expect(updateResponse.status).toBe(202);
    expect(messages).toHaveLength(1);
    expect(messages[0].data.fullName).toBe("Test Member");
  });
});
