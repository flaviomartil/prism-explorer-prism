/**
 * XDR types the decoder will try when handed an unlabelled base64 blob, in the
 * order it tries them. ScVal sits last on purpose: it is by far the most
 * permissive type, so anything that also parses as a richer type should be
 * reported as that type instead.
 *
 * This list lives in its own module, with no stellar-sdk import, so the
 * client-side decoder form can offer it as selector options without pulling
 * the SDK into the browser bundle (decoding itself stays server-side).
 */
export const CANDIDATE_XDR_TYPES = [
  "TransactionEnvelope",
  "TransactionResult",
  "TransactionMeta",
  "LedgerEntry",
  "LedgerKey",
  "ScSpecEntry",
  "SorobanAuthorizationEntry",
  "SorobanTransactionData",
  "ContractEvent",
  "DiagnosticEvent",
  "ScVal",
] as const;

export type XdrTypeName = (typeof CANDIDATE_XDR_TYPES)[number];

/** A type the user can ask the decoder to use, or "auto" to auto-detect. */
export type XdrTypeSelection = XdrTypeName | "auto";

export function isXdrTypeName(value: unknown): value is XdrTypeName {
  return (
    typeof value === "string" &&
    (CANDIDATE_XDR_TYPES as readonly string[]).includes(value)
  );
}
