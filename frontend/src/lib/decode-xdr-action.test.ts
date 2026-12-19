import { beforeEach, describe, expect, it, vi } from "vitest";
import { decodeXdrAction } from "./actions";
import { decodeAnyXdr, type XdrDecodeResult } from "./xdr";

const mockDecodeAnyXdr = vi.mocked(decodeAnyXdr);

vi.mock("./xdr", () => ({
  decodeAnyXdr: vi.fn().mockReturnValue(null),
  coerceArgInput: vi.fn(),
}));

vi.mock("./soroban", () => ({
  lookupStorageEntry: vi.fn(),
  parseStorageKeyInput: vi.fn(),
  simulateInvocation: vi.fn(),
}));
// Server actions read the caller's headers; there is no request in a unit test.
vi.mock("next/headers", () => ({ headers: () => new Headers() }));

describe("decodeXdrAction (issue #44 — XDR size cap)", () => {
  it("rejects empty input", async () => {
    const result = await decodeXdrAction("   ");
    expect(result).toHaveProperty("error");
  });

  it("rejects input larger than 64 KB", async () => {
    const oversized = "A".repeat(64 * 1024 + 1);
    const result = await decodeXdrAction(oversized);
    expect(result).toHaveProperty("error");
    expect((result as { error: string }).error).toMatch(/too large/i);
  });

  it("accepts input exactly at the 64 KB limit without the size error", async () => {
    const atLimit = "A".repeat(64 * 1024);
    const result = await decodeXdrAction(atLimit);
    // decodeAnyXdr is mocked to return null — the "not valid XDR" error is expected,
    // but the "too large" guard must not fire.
    expect((result as { error: string }).error).not.toMatch(/too large/i);
  });
});

describe("decodeXdrAction with a chosen type (issue #449)", () => {
  beforeEach(() => {
    mockDecodeAnyXdr.mockReset();
    mockDecodeAnyXdr.mockReturnValue(null);
  });

  it("defaults to auto-detect", async () => {
    await decodeXdrAction("AAAAAAAAAAA=");
    expect(mockDecodeAnyXdr).toHaveBeenCalledWith("AAAAAAAAAAA=", "auto");
  });

  it("passes a chosen type through to the decoder", async () => {
    const decoded: XdrDecodeResult = {
      type: "ScVal",
      fields: [{ label: "Value", value: "false" }],
      partial: false,
      candidates: ["TransactionMeta", "ScVal"],
    };
    mockDecodeAnyXdr.mockReturnValue(decoded);

    const result = await decodeXdrAction("AAAAAAAAAAA=", "ScVal");
    expect(result).toEqual(decoded);
    expect(mockDecodeAnyXdr).toHaveBeenCalledWith("AAAAAAAAAAA=", "ScVal");
  });

  it("names the chosen type when the blob does not decode as it", async () => {
    const result = await decodeXdrAction("AAAAAAAAAAA=", "LedgerKey");
    expect((result as { error: string }).error).toMatch(
      /Not valid XDR as LedgerKey/
    );
  });

  it("keeps the generic error for an auto-detect miss", async () => {
    const result = await decodeXdrAction("AAAAAAAAAAA=");
    expect((result as { error: string }).error).toMatch(
      /Not valid XDR of a type Prism recognizes/
    );
  });
});
