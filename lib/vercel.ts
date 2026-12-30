import { inject, track } from "@vercel/analytics";
import { analyticsOn, type EventName, type Payload } from "./analytics";

export function connect() {
  inject({
    mode: "production",
    // Leave out query strings and challenge codes. Respect a later opt-out.
    beforeSend: (event) =>
      analyticsOn()
        ? { ...event, url: location.origin + location.pathname }
        : null,
  });
  return (name: EventName, props: Payload) => track(name, props);
}
