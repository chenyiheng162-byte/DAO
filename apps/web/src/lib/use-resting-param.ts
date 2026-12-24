import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";

/** How long a value rests before it goes to the address. */
const REST_MS = 300;

/**
 * A param of the page's address that may change many times a second, as a
 * search does with each letter. It answers at once, and reaches the address
 * once it rests, replacing the entry in the browser's history. Back or a link
 * change it too. Empty, it is left out of the address.
 */
export function useRestingParam(
  name: string,
): [string, (next: string) => void] {
  const [params, setParams] = useSearchParams();
  const address = params.get(name) ?? "";
  const [value, setValue] = useState(address);
  // the value last seen in the address, and the last one written there from here
  const [seen, setSeen] = useState(address);
  const [written, setWritten] = useState(address);
  if (seen !== address) {
    setSeen(address);
    // Back or a link changed it, not this page
    if (written !== address) {
      setWritten(address);
      setValue(address);
    }
  }

  useEffect(() => {
    if (value === address) return;
    const rest = setTimeout(() => {
      setWritten(value);
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value) next.set(name, value);
          else next.delete(name);
          return next;
        },
        { replace: true, preventScrollReset: true },
      );
    }, REST_MS);
    return () => clearTimeout(rest);
  }, [name, value, address, setParams]);

  return [value, setValue];
}
