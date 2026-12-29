import {
  BaseError,
  ContractFunctionRevertedError,
  ContractFunctionZeroDataError,
} from "viem";

/**
 * Whether a failed read is the contract's own answer, a revert or no data at
 * all, and not a failure of the node or of the network. An enforcer from
 * before the DAO's tree answers this way when asked for the tree's settings;
 * a node that fails says nothing of the enforcer, so its error stands.
 */
export const isTheContractsAnswer = (error: unknown): boolean =>
  error instanceof BaseError &&
  error.walk(
    (e) =>
      e instanceof ContractFunctionRevertedError ||
      e instanceof ContractFunctionZeroDataError,
  ) !== null;
