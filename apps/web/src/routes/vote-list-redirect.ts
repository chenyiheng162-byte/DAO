import { redirect } from "react-router";

/** Every claim to vote on, in one list, was a page. Each is voted on where it belongs now, so its links land on the quests. */
export function loader() {
  return redirect("/quests", 301);
}
