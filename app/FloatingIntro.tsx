import { useEffect, type ComponentProps, type CSSProperties } from "react";
import { DesignSample } from "./Design";
import { TasteMark } from "./TasteMark";

const reducedMotion = "(prefers-reduced-motion: reduce)";
const introKey = "taste-lab:intro-seen";

// These display briefs are independent of the training and test pools.
const designs: (ComponentProps<typeof DesignSample> & { position: string })[] =
  [
    {
      position: "upper-left",
      id: 3,
      kind: "art",
      brief: ["Trace", "Monoprint Studies", "", "", 0],
      colors: ["#ff5024", "#241510"],
      value: 96,
    },
    {
      position: "upper-middle",
      id: 7,
      kind: "journal",
      brief: ["Fringe", "Material Notes", "Gent, BE", "Volume 04", 4],
      colors: ["#b4a0ff", "#231950"],
      value: 72,
      detail: "A journal of edges, curves and the tools that shape them.",
    },
    {
      position: "upper-right",
      id: 1,
      kind: "record",
      brief: ["Vela", "Midnight Refrains", "", "", 3],
      colors: ["#f4d6d2", "#652831"],
      value: 8,
    },
    {
      position: "left",
      id: 4,
      kind: "site",
      brief: ["Arc", "Open Form", "Porto, PT", "02–06 Jun", 4],
      colors: ["#132f2b", "#b7dfd8"],
      value: 80,
    },
    {
      position: "right",
      id: 2,
      kind: "site",
      brief: ["Mora", "Paper Studies", "Leeds, UK", "12 Apr", 1],
      colors: ["#fe849f", "#430c1d"],
      value: 72,
    },
    {
      position: "lower-left",
      id: 0,
      kind: "can",
      brief: ["Mizu", "Sparkling Water", "", "", 0],
      colors: ["#f4d6d2", "#652831"],
      value: 0,
      detail: "Hibiscus",
    },
    {
      position: "lower-middle",
      id: 6,
      kind: "ticket",
      brief: ["Relay", "Sound Assembly", "Dublin, IE", "22 Jun", 1],
      colors: ["#3750ea", "#ffffff"],
      value: 64,
    },
    {
      position: "lower-right",
      id: 5,
      kind: "art",
      brief: ["Strata", "Relief Prints", "", "", 1],
      colors: ["#1c2534", "#d9e7fa"],
      value: 104,
    },
  ];

export function claimFloatingIntro() {
  if (
    window.matchMedia(reducedMotion).matches ||
    document.activeElement !== document.body
  )
    return false;
  try {
    if (sessionStorage.getItem(introKey)) return false;
    sessionStorage.setItem(introKey, "1");
    return true;
  } catch {
    return false;
  }
}

export function FloatingIntro({
  onEnd,
}: {
  onEnd: (reason: "completed" | "dismissed") => void;
}) {
  useEffect(() => {
    const dismiss = () => onEnd("dismissed");
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    // Dismiss before the gallery receives the original input.
    for (const event of ["pointerdown", "keydown", "focusin", "wheel"])
      window.addEventListener(event, dismiss, options);
    const motion = window.matchMedia(reducedMotion);
    motion.addEventListener("change", dismiss, { signal: controller.signal });
    if (motion.matches) dismiss();
    return () => controller.abort();
  }, [onEnd]);

  return (
    <div
      className="floating-intro"
      aria-hidden
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) onEnd("completed");
      }}
    >
      <div className="intro-stage">
        {designs.map(({ position, ...design }, index) => (
          <div
            key={position}
            className="intro-design"
            data-position={position}
            style={{ "--delay": `${(index % 3) * 36}ms` } as CSSProperties}
          >
            <DesignSample {...design} />
          </div>
        ))}
        <div className="intro-wordmark">
          <TasteMark />
          taste lab
        </div>
      </div>
    </div>
  );
}
