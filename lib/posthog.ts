import posthog from "posthog-js/dist/module.slim.no-external";
import { clean, type EventName, type Payload } from "./analytics";

// PostHog's own properties that are kept. Everything else is dropped.
const kept = [
  "token",
  "distinct_id",
  "$device_id",
  "$session_id",
  "$window_id",
  "$insert_id",
  "$time",
  "$lib",
  "$lib_version",
  "$process_person_profile",
  "$browser",
  "$os",
  "$device_type",
  "$referring_domain",
];

export function connect(key: string, host: string) {
  posthog.init(key, {
    api_host: host,
    // The identifier lasts until the page unloads. No cookies or storage.
    persistence: "memory",
    person_profiles: "never",
    autocapture: false,
    rageclick: false,
    capture_pageview: false,
    capture_pageleave: false,
    capture_heatmaps: false,
    capture_dead_clicks: false,
    capture_exceptions: false,
    capture_performance: false,
    disable_session_recording: true,
    disable_surveys: true,
    disable_product_tours: true,
    disable_conversations: true,
    disable_web_experiments: true,
    disable_external_dependency_loading: true,
    advanced_disable_flags: true,
    save_campaign_params: false,
    save_referrer: false,
    before_send(event) {
      const own = event && clean(event.event, event.properties);
      if (!own) return null;
      return {
        uuid: event.uuid,
        event: event.event,
        timestamp: event.timestamp,
        properties: {
          ...Object.fromEntries(
            kept
              .filter((k) => k in event.properties)
              .map((k) => [k, event.properties[k]]),
          ),
          ...own,
          // Leave out query strings and challenge codes.
          $current_url: location.origin + location.pathname,
          $geoip_disable: true,
        },
      };
    },
  });
  return (name: EventName, props: Payload) => {
    posthog.capture(name, props);
  };
}
