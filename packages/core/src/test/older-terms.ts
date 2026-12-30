import { sliceHex, zeroAddress, zeroHash, type Address, type Hex } from "viem";

import { encodeTreeTerms } from "../delegation/quest-vote-enforcer";

/**
 * Terms in a layout an enforcer before v3 read and v3 refuses (ADR 0186): the
 * first 96 bytes of today's terms (the wallet, the domain and the cap), 128
 * (those and the manager) or 160 (those and the delegate link). For the tests
 * that show such terms are refused.
 */
export function olderTerms(
  bytes: 96 | 128 | 160,
  fields: {
    wallet: Address;
    domainId: Hex;
    capPerQuest: bigint;
    manager?: Address;
    delegateLink?: Hex;
  },
): Hex {
  return sliceHex(
    encodeTreeTerms({
      manager: zeroAddress,
      delegateLink: zeroHash,
      ...fields,
      maxDepth: 0n,
      snapshotRoot: zeroHash,
    }),
    0,
    bytes,
  );
}
