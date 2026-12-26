// Append to apps/web/src/delegation/use-my-delegations.test.tsx on #107 (da1c50a), add after the imports:
//   import { privateKeyToAccount } from "viem/accounts";
//   const THIRD = privateKeyToAccount(`0x${"7".repeat(64)}`);
describe("zz probe: ended delegations", () => {
  it("does not pass a carried voice on to an ended delegate", async () => {
    await funded();
    await publishDelegation(config, OWNER, DELEGATE.address, {
      cap: parseEther("1"),
    });
    await publishDelegation(config, OWNER, THIRD.address, {
      cap: parseEther("1"),
      expiresAt: 1n,
    });
    // a voice from a wallet that is neither delegate, so no loop
    const carried = await publishDelegation(config, OTHER, OWNER.address, {
      cap: parseEther("4"),
    });
    const { result } = await loaded();
    const plan = result.current.passOnPlan(carried.hash);
    console.log(
      plan?.sign.map((s) => [s.delegate, s.cap.toString()]),
      plan?.skipped,
    );
    expect(plan?.sign.map((s) => [s.delegate, s.cap])).toEqual([
      [DELEGATE.address, parseEther("4")],
    ]);
  });

  it("ends the relay when the delegation it follows ends", async () => {
    await funded();
    await onboard(config, DELEGATE);
    net.reads.isTermCreated = () => false;
    await publishDelegation(config, OTHER, OWNER.address, {
      cap: parseEther("4"),
    });
    const { result } = await loaded();
    const expiresAt = BigInt(Math.floor(Date.now() / 1000) + 3_600);
    await act(() =>
      result.current.save({
        total: parseEther("2"),
        rows: [
          {
            delegate: DELEGATE.address,
            percent: 100,
            domainId: config.collectionId,
            expiresAt,
          },
        ],
      }),
    );
    const ends = pinnedPublications().map((p) => [
      p.kind,
      expiryOf(p.delegation),
    ]);
    console.log(ends, "asked", expiresAt);
    expect(ends.find(([kind]) => kind === "relay")?.[1]).toBe(expiresAt);
  });
});
