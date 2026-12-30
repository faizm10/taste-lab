import { useEffect, useRef, useState } from "react";
import { Copy, Download } from "lucide-react";
import type { Profile } from "../lib/profile";
import { download } from "../lib/download";
import { track } from "../lib/analytics";

function paint(canvas: HTMLCanvasElement, p: Profile) {
  const c = canvas.getContext("2d")!;
  c.textAlign = "left";
  const [paper, ink] = p.observed.swatches;
  c.fillStyle = paper;
  c.fillRect(0, 0, 1000, 1200);
  c.fillStyle = ink;
  c.font = '500 38px "Inter Variable"';
  c.fillText("✳  taste lab", 60, 85);
  c.textAlign = "right";
  c.font = '400 30px "Manrope Variable"';
  c.fillText("visual profile", 940, 82);
  c.save();
  c.translate(500, 458);
  c.scale(0.9, 0.9);
  const attributes = p.inferred.attributes;
  const petals = 6 + Math.round(3 * Math.abs(attributes[3].weight));
  c.strokeStyle = paper;
  c.lineWidth = 4;
  for (let i = 0; i < 120; i++) {
    const a = (i * Math.PI) / 60;
    const r = 187 + Math.cos(a * petals) * 42;
    c.beginPath();
    c.ellipse(
      Math.cos(a) * r * 1.35,
      Math.sin(a) * r,
      132 + attributes[0].weight * 22,
      44,
      a + 0.52 + attributes[5].weight * 0.2,
      0,
      2 * Math.PI,
    );
    c.fill();
    c.stroke();
  }
  c.restore();
  c.textAlign = "center";
  c.letterSpacing = "-3px";
  c.font = '500 98px "Inter Variable"';
  c.fillText(p.name, 500, 934, 900);
  c.letterSpacing = "0px";
  c.font = '400 32px "Inter Variable"';
  const r = p.evaluation.final;
  c.fillText(
    r
      ? `Taste Lab matched ${r.hits} of ${r.n} test picks`
      : "No decisive test choices",
    500,
    1015,
  );
  p.observed.swatches.forEach((color, i) => {
    c.fillStyle = color;
    c.fillRect(
      (i * 1000) / p.observed.swatches.length,
      1100,
      Math.ceil(1000 / p.observed.swatches.length),
      100,
    );
  });
}
export function Share({ profile, code }: { profile: Profile; code: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState("");
  const url =
    location.protocol === "file:"
      ? ""
      : new URL(`/#${code}`, location.origin).href;
  useEffect(() => {
    const el = canvas.current!;
    paint(el, profile);
    document.fonts.ready.then(() => paint(el, profile));
  }, [profile]);
  async function offline() {
    try {
      const result = await fetch("/taste-challenge.html");
      if (!result.ok) throw Error();
      const html = (await result.text()).replace(
        'data-challenge="challenge-v2"',
        'data-challenge="' + code + '"',
      );
      if (!html.includes('data-challenge="' + code + '"')) throw Error();
      download("taste-challenge.html", new Blob([html], { type: "text/html" }));
      track("offline_downloaded");
    } catch {
      setStatus(
        "Could not prepare the offline challenge. Try again when connected.",
      );
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link copied");
      track("challenge_link_copied");
    } catch {
      setStatus("Select the link below to copy it manually.");
    }
  }
  return (
    <div className="share">
      <canvas
        ref={canvas}
        width={1000}
        height={1200}
        aria-label={`${profile.name} profile card with aggregate test result and swatches`}
      />
      <button
        className="primary"
        onClick={() =>
          canvas.current!.toBlob((blob) => {
            if (!blob)
              return setStatus("Image export failed. Please try again.");
            download("taste-card.png", blob);
            track("card_saved");
          })
        }
      >
        <Download />
        Save card
      </button>
      {url ? (
        <>
          <button onClick={copy}>
            <Copy />
            Copy challenge link
          </button>
          <div role="status">{status}</div>
          <p>
            Friends get the same test with their own training. No votes or
            results are included.
          </p>
          {/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && (
            <p>
              This link runs locally.{" "}
              {profile.edition === 2
                ? "Send the offline file to play on another device."
                : "Friends need a local copy of Taste Lab."}
            </p>
          )}
          <input
            aria-label="Challenge link"
            readOnly
            value={url}
            onFocus={(e) => e.currentTarget.select()}
          />
          {profile.edition === 2 && (
            <button onClick={offline}>
              <Download />
              Download offline challenge
            </button>
          )}
        </>
      ) : (
        <p>
          Your choices stay on this device. The original HTML file always starts
          with its original test.
        </p>
      )}
    </div>
  );
}
