import { describe, expect, it } from "vitest";
import { PG_NO_DATA_FOUND, pgErrorCode } from "@/lib/db/errors";

describe("pgErrorCode", () => {
  it("reads the code from a driver error or from a wrapped one", () => {
    expect(pgErrorCode({ code: "P0002" })).toBe(PG_NO_DATA_FOUND);
    expect(pgErrorCode({ message: "Failed query", cause: { code: "42501" } })).toBe("42501");
    expect(pgErrorCode(new Error("plain"))).toBeUndefined();
    expect(pgErrorCode(null)).toBeUndefined();
  });
});
