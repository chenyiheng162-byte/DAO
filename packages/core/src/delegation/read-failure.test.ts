// @vitest-environment node
import {
  CallExecutionError,
  ContractFunctionExecutionError,
  ContractFunctionRevertedError,
  ContractFunctionZeroDataError,
  HttpRequestError,
  type BaseError,
} from "viem";
import { describe, expect, it } from "vitest";

import { isTheContractsAnswer } from "./read-failure";

const FUNCTION = "IS_DOMAIN_OF_ID";

/** A failed `readContract`, as viem throws it: its cause under the read's own error. */
const failedRead = (cause: BaseError) =>
  new ContractFunctionExecutionError(cause, {
    abi: [],
    functionName: FUNCTION,
  });

describe("isTheContractsAnswer: whose failure a failed read is", () => {
  it("a revert is the contract's answer", () => {
    const reverted = new ContractFunctionRevertedError({
      abi: [],
      functionName: FUNCTION,
      message: "execution reverted",
    });
    expect(isTheContractsAnswer(failedRead(reverted))).toBe(true);
    expect(isTheContractsAnswer(reverted)).toBe(true);
  });

  it("no data at all is the contract's answer: no code at the address, or no such function", () => {
    const empty = new ContractFunctionZeroDataError({ functionName: FUNCTION });
    expect(isTheContractsAnswer(failedRead(empty))).toBe(true);
  });

  it("a node or a network that fails is not", () => {
    const http = new HttpRequestError({
      url: "https://rpc.example",
      status: 429,
    });
    expect(
      isTheContractsAnswer(failedRead(new CallExecutionError(http, {}))),
    ).toBe(false);
  });

  it("an error that is not viem's is not", () => {
    expect(isTheContractsAnswer(new Error("execution reverted"))).toBe(false);
    expect(isTheContractsAnswer("execution reverted")).toBe(false);
    expect(isTheContractsAnswer(undefined)).toBe(false);
  });
});
