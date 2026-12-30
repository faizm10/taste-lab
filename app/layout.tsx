import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/archivo/index.css";
import "@fontsource/bodoni-moda/latin-500-italic.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./style.css";

export const metadata = {
  title: "Taste Lab — Discover your visual taste",
  description:
    "Pick the designs you love and see how well a model learns your taste. Private, in your browser.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
