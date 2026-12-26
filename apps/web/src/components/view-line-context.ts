import { createContext, use } from "react";

export interface ViewLineInfo {
  id: string;
  /** Where it opens. */
  href?: string;
}

/** The line around, for the link or the button that opens it. */
export const ViewLineContext = createContext<ViewLineInfo>({ id: "" });

export const useViewLine = () => use(ViewLineContext);
