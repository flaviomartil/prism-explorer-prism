import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import XdrDecoder from "./XdrDecoder";
import { CANDIDATE_XDR_TYPES } from "@/lib/xdr/candidates";

vi.mock("@/lib/actions", () => ({
  decodeXdrAction: vi.fn().mockResolvedValue(null),
}));

const ambiguousResult = {
  type: "TransactionMeta" as const,
  fields: [{ label: "Meta version", value: "v0" }],
  partial: false,
  candidates: ["TransactionMeta", "ScVal"] as const,
};

describe("XdrDecoder type selector (issue #449)", () => {
  it("defaults to auto-detect and offers every candidate type", () => {
    const html = renderToStaticMarkup(createElement(XdrDecoder, {}));

    expect(html).toContain('id="xdr-type"');
    expect(html).toContain("Auto-detect");
    for (const name of CANDIDATE_XDR_TYPES) {
      expect(html).toContain(`<option value="${name}"`);
    }
    expect(html).toContain('<option value="auto" selected="">');
  });

  it("honours an initially chosen type", () => {
    const html = renderToStaticMarkup(
      createElement(XdrDecoder, { initialType: "ScVal" })
    );

    expect(html).toContain('<option value="ScVal" selected="">');
    expect(html).not.toContain('<option value="auto" selected="">');
  });

  it("lists every round-tripping candidate for an ambiguous blob", () => {
    const html = renderToStaticMarkup(
      createElement(XdrDecoder, {
        initialInput: "AAAAAAAAAAA=",
        initialResult: {
          ...ambiguousResult,
          candidates: [...ambiguousResult.candidates],
        },
      })
    );

    expect(html).toContain("round-trips as more than one type");
    expect(html).toContain("TransactionMeta, ScVal");
    // The other interpretation is offered as a button, the current one
    // is marked as such.
    expect(html).toContain(">ScVal</button>");
    expect(html).toContain("TransactionMeta (current)");
  });

  it("does not list alternatives for an unambiguous blob", () => {
    const html = renderToStaticMarkup(
      createElement(XdrDecoder, {
        initialResult: {
          type: "ScVal",
          fields: [{ label: "Value", value: "99" }],
          partial: false,
        },
      })
    );

    expect(html).not.toContain("round-trips as more than one type");
  });
});
