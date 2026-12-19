// XDR / ScVal decoding utilities for Prism, built on @stellar/stellar-sdk.
// The implementation is split by responsibility across the sibling modules;
// import from here and the split stays an internal detail.
export { coerceArgInput } from "./coerce";
export {
  decodeScVal,
  scValToDisplay,
  decodeXdr,
  decodeScValXdr,
  scValTypeLabel,
} from "./display";
export {
  parseContractSpec,
  parseContractTypes,
  parseContractEvents,
} from "./spec";
export type {
  ParsedFunctionSpec,
  EventParamSpec,
  ParsedEventSpec,
  ParsedTypeDef,
} from "./spec";
export {
  decodeInvocations,
  decodeInvocation,
  decodeAuthorizations,
  decodeAuthorizationEntry,
  decodeDeployments,
  describeCredentials,
  getResourceUsage,
} from "./invocation";
export {
  describeAuthorizations,
  decodeSimulationEvents,
  decodeSimulationFootprint,
  describeLedgerKey,
} from "./simulation";
export {
  identifyXdr,
  identifyAllXdr,
  identifyXdrCandidates,
  base64FromQueryParam,
  decodeAnyXdr,
  CANDIDATE_XDR_TYPES,
  isXdrTypeName,
} from "./identify";
export type {
  XdrTypeName,
  XdrTypeSelection,
  XdrField,
  XdrDecodeResult,
} from "./identify";
export { decodeTransactionFailure } from "./failure";
export type { TransactionFailure, TransactionFailureResult } from "./failure";
