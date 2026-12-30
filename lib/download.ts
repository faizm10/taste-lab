export function download(file: string, content: Blob | string) {
  const a = document.createElement("a");
  const type = file.endsWith("json") ? "application/json" : "text/markdown";
  a.href = URL.createObjectURL(
    typeof content === "string" ? new Blob([content], { type }) : content,
  );
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
