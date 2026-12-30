import { useState } from "react";
import { analyticsOn, browserOptOut, setAnalytics } from "../lib/analytics";

export function UsageAnalytics() {
  const [on, setOn] = useState(analyticsOn);
  const [saved, setSaved] = useState(true);
  const blocked = browserOptOut();
  return (
    <div className="usage">
      <button
        role="switch"
        aria-checked={on}
        aria-label="Usage analytics"
        disabled={blocked}
        onClick={() => {
          setSaved(setAnalytics(!on));
          setOn(!on);
        }}
      >
        Usage analytics
        <span>{on ? "On" : "Off"}</span>
      </button>
      <p>
        {blocked
          ? "Off because your browser asks sites not to track you."
          : "Counts feature use and test scores. Never includes which designs you pick or your profile."}
      </p>
      {!saved && (
        <p role="alert">This setting will last until you close the page.</p>
      )}
    </div>
  );
}
