import { describe, expect, test } from "bun:test";
import { authMiddleware } from "../src/config/middleware.js";
import { config } from "../src/config/index.js";
import { registration } from "../src/config/constants.js";
import Membership from "../src/services/db/modelsXschema/membership.js";
import { getUnprovisionMember } from "../src/services/db/repository/membership.js";
import { isValidMembershipUpdate } from "../src/routes/membership.js";
import { isValidTopupUpdate } from "../src/routes/topup.js";

const runAuth = (authorization) => {
  let status;
  let nextCalled = false;
  const res = {
    status(value) {
      status = value;
      return this;
    },
    json() {
      return this;
    },
  };
  authMiddleware({ headers: { authorization } }, res, () => {
    nextCalled = true;
  });
  return { status, nextCalled };
};

describe("authorization", () => {
  test("rejects missing and malformed credentials with 401", () => {
    expect(runAuth(undefined)).toEqual({ status: 401, nextCalled: false });
    expect(runAuth("Basic abc")).toEqual({ status: 401, nextCalled: false });
    expect(runAuth("Bearer a b")).toEqual({ status: 401, nextCalled: false });
  });

  test("allows a matching decoded Bearer token and forbids a wrong token", () => {
    const original = config.authorization.bearer;
    config.authorization.bearer = "test-secret";
    try {
      expect(
        runAuth(`Bearer ${Buffer.from("test-secret").toString("base64")}`),
      ).toEqual({
        status: undefined,
        nextCalled: true,
      });
      expect(
        runAuth(`Bearer ${Buffer.from("wrong-secret").toString("base64")}`),
      ).toEqual({
        status: 403,
        nextCalled: false,
      });
    } finally {
      config.authorization.bearer = original;
    }
  });
});

describe("update validation", () => {
  test("requires membership fields to be present and non-null", () => {
    const valid = {
      id: "1",
      profileCreated: false,
      mktID: "m1",
      registrationType: registration,
    };
    expect(isValidMembershipUpdate(valid)).toBe(true);
    expect(isValidMembershipUpdate({ ...valid, mktID: null })).toBe(false);
    expect(
      isValidMembershipUpdate({ ...valid, registrationType: undefined }),
    ).toBe(false);
    expect(isValidMembershipUpdate(undefined)).toBe(false);
  });

  test("requires all top-up fields to be present and non-null", () => {
    const valid = {
      id: "1",
      status: "active",
      mikrotikTopupDate: "2026-01-01",
      uptimeLimitBeforeTopup: "1h",
      uptimeLimitAfterTopup: "2h",
    };
    expect(isValidTopupUpdate(valid)).toBe(true);
    expect(isValidTopupUpdate({ ...valid, uptimeLimitAfterTopup: null })).toBe(
      false,
    );
    expect(isValidTopupUpdate(undefined)).toBe(false);
  });
});

test("queries unprovisioned memberships with Boolean false", async () => {
  const original = Membership.findOne;
  let query;
  Membership.findOne = (value) => {
    query = value;
    return { lean: async () => null };
  };
  try {
    await getUnprovisionMember();
    expect(query).toEqual({
      profileCreated: false,
      registrationType: registration,
    });
  } finally {
    Membership.findOne = original;
  }
});
