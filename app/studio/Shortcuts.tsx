import { useEffect, useRef } from "react";
import { X } from "lucide-react";

const keys: [string, string][] = [
  ["1 to 4", "page, wall, parts, directions"],
  ["[ and ]", "previous and next page"],
  ["D, T, P", "desktop, tablet, phone width"],
  ["U", "use the page"],
  ["\\", "hide or show everything around the page"],
  ["B, held", "see the design before what you’re trying"],
  ["?", "this list"],
];
const always: [string, string][] = [
  ["⌘ or Ctrl + Z", "undo"],
  ["Shift + ⌘ or Ctrl + Z", "redo"],
  ["⌘ or Ctrl + E", "export"],
  ["Esc", "stop trying a style or suggestion"],
  ["⌘ or Ctrl + V", "add a copied picture or link"],
];
export function Shortcuts({
  on,
  setOn,
  onGuide,
  onClose,
}: {
  on: boolean;
  setOn: (on: boolean) => void;
  onGuide: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  const rows = (list: [string, string][]) => (
    <dl>
      {list.map(([key, what]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>{what}</dd>
        </div>
      ))}
    </dl>
  );
  return (
    <dialog
      ref={dialog}
      className="st-export st-keys"
      aria-labelledby="st-keys-title"
      onClose={onClose}
    >
      <button
        className="circle dismiss"
        aria-label="Close"
        onClick={() => dialog.current?.close()}
      >
        <X />
      </button>
      <h2 id="st-keys-title">shortcuts</h2>
      {rows(always)}
      <div data-off={!on || undefined}>{rows(keys)}</div>
      <label className="st-pick">
        <input
          type="checkbox"
          checked={on}
          onChange={(e) => setOn(e.target.checked)}
        />
        single-key shortcuts
      </label>
      <button
        className="st-link"
        onClick={() => {
          onGuide();
          dialog.current?.close();
        }}
      >
        take the walkthrough again
      </button>
    </dialog>
  );
}
