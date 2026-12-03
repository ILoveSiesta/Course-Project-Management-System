import { Prisma } from "@prisma/client";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../src/app.js";
import * as prismaModule from "../../src/prisma.js";

describe("NFR-05 forced 5xx error shape (TD-02, #116)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("TEST-NFR05-01: POST /api/auth/login DB error with SQL text and stack returns safe 500 JSON without internals", async () => {
    const app = createApp();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const dbError = new Error(
      'SELECT id, "passwordHash" FROM "User" WHERE email = \'student1@cpms.test\' -- relation "User" does not exist'
    );

    const findUnique = vi.fn().mockRejectedValueOnce(dbError);
    vi.spyOn(prismaModule, "getPrisma").mockReturnValue({
      user: { findUnique },
    } as any);

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "student1@cpms.test", password: "demo-password" });

    expect(res.status).toBe(500);
    expect(res.headers["content-type"]).toMatch(/application\/json/i);
    expect(res.body).toEqual({
      error: { code: "INTERNAL_ERROR", message: "Unexpected server error" },
    });
    expect(res.text).not.toMatch(/stack|SELECT|FROM|passwordHash|relation|at\s+\S+/i);
    expect(findUnique).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledWith(dbError);
  });

  it("TEST-NFR05-01: PrismaClientUnknownRequestError and non-Error throws on /api/auth/login return safe 500 JSON without Prisma details", async () => {
    const app = createApp();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const prismaUnknown = new Prisma.PrismaClientUnknownRequestError(
      "Invalid prisma.user.findUnique() invocation: raw SQL details",
      { clientVersion: "5.22.0" }
    );
    const findUnique = vi
      .fn()
      .mockRejectedValueOnce(prismaUnknown)
      .mockRejectedValueOnce("raw-db-secret-token");

    vi.spyOn(prismaModule, "getPrisma").mockReturnValue({
      user: { findUnique },
    } as any);

    const prismaRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "student1@cpms.test", password: "demo-password" });

    expect(prismaRes.status).toBe(500);
    expect(prismaRes.headers["content-type"]).toMatch(/application\/json/i);
    expect(prismaRes.body).toEqual({
      error: { code: "INTERNAL_ERROR", message: "Unexpected server error" },
    });
    expect(prismaRes.text).not.toMatch(/Prisma|clientVersion|5\.22\.0|raw SQL|raw-db-secret-token|stack/i);

    const stringThrowRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "student1@cpms.test", password: "demo-password" });

    expect(stringThrowRes.status).toBe(500);
    expect(stringThrowRes.headers["content-type"]).toMatch(/application\/json/i);
    expect(stringThrowRes.body).toEqual({
      error: { code: "INTERNAL_ERROR", message: "Unexpected server error" },
    });
    expect(stringThrowRes.text).not.toMatch(/Prisma|clientVersion|5\.22\.0|raw SQL|raw-db-secret-token|stack/i);
    expect(findUnique).toHaveBeenCalledTimes(2);
    expect(errorSpy).toHaveBeenCalledTimes(2);
    expect(errorSpy).toHaveBeenNthCalledWith(1, prismaUnknown);
    expect(errorSpy).toHaveBeenNthCalledWith(2, "raw-db-secret-token");
  });
});
