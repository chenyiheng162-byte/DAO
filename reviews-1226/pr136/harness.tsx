import { useState } from "react";
import { createRoot } from "react-dom/client";
import { rebalanceShares } from "@intuition-box/core/delegation/delegate-split";
import { ShareSlider } from "./share-slider";

function Editor() {
  const q = new URLSearchParams(location.search);
  const [shares, setShares] = useState<Record<string, number>>(
    JSON.parse(q.get("shares") ?? '{"Zet":60,"Max":40}'),
  );
  const locked = JSON.parse(q.get("locked") ?? "[]");
  (window as any).shares = shares;
  return (
    <>
      {Object.entries(shares).map(([name, value]) => (
        <ShareSlider key={name} label={name} value={value} amountAt={() => null}
          onChange={(next) => setShares((all) => rebalanceShares(all, name, next, locked))} />
      ))}
      <button id="out">out</button>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Editor />);
