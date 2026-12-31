// Sites and images dropped anywhere on a screen.
import { useRef, useState, type DragEvent } from "react";

export type Things = File[] | string;
const carries = (d: DataTransfer) =>
  d.types.includes("Files") || d.types.includes("text/uri-list");

/** Things dragged from the screen itself, such as a reference being reordered, stay out of it. */
export function useDropping(onThings: (things: Things) => void, on = true) {
  const [over, setOver] = useState(false);
  const own = useRef(false);
  const ours = (e: DragEvent) => on && !own.current && carries(e.dataTransfer);
  return {
    over: over && on,
    zone: {
      onDragStart: () => {
        own.current = true;
      },
      onDragEnd: () => {
        own.current = false;
      },
      onDragOver: (e: DragEvent) => {
        if (!ours(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
        setOver(true);
      },
      onDragLeave: (e: DragEvent) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          setOver(false);
      },
      onDrop: (e: DragEvent) => {
        setOver(false);
        if (!ours(e)) return;
        e.preventDefault();
        const files = [...e.dataTransfer.files];
        const link = e.dataTransfer.getData("text/uri-list");
        if (files.length) onThings(files);
        else if (link) onThings(link);
      },
    },
  };
}
