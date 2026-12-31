import type { Metadata } from "next";
import { analyticsConfigured } from "../../lib/analytics";
import { studyHash } from "../../lib/entry";
import { Links } from "../Links";
import { TasteMark } from "../TasteMark";
import { images, site } from "../site";

const title = "About Taste Lab";
const description =
  "How a small model learns your design taste from a few choices, the research behind the method and what it can’t tell you.";
const url = site && new URL("about", site);
export const metadata: Metadata = {
  title,
  description,
  alternates: url && { canonical: url },
  openGraph: {
    type: "website",
    siteName: "Taste Lab",
    title,
    description,
    url,
    images,
  },
  twitter: { card: "summary_large_image", title, description, images },
};

const papers = [
  {
    use: "Learning from pairs",
    title: "Rank Analysis of Incomplete Block Designs",
    by: "Bradley and Terry, 1952",
    href: "https://doi.org/10.1093/biomet/39.3-4.324",
    note: "Turns a series of A or B choices into a score for each option. Taste Lab scores seven design traits this way.",
  },
  {
    use: "Choosing the next pair",
    title: "Information-Based Objective Functions for Active Data Selection",
    by: "MacKay, 1992",
    href: "https://doi.org/10.1162/neco.1992.4.4.590",
    note: "Asks the question expected to teach the model the most. Taste Lab uses this idea to pick what you see next.",
  },
  {
    use: "Showing the uncertainty",
    title:
      "Probable Inference, the Law of Succession, and Statistical Inference",
    by: "Wilson, 1927",
    href: "https://doi.org/10.1080/01621459.1927.10502953",
    note: "Gives the range shown beside your score. It stays wide because there are only a few test pairs.",
  },
  {
    use: "Why taste is personal",
    title:
      "DesignPref: Capturing Personal Preferences in Visual Design Generation",
    by: "Peng, Bigham and Wu, 2025",
    href: "https://arxiv.org/abs/2511.20513",
    note: "Twenty professional designers often disagreed about the same designs, and personalized models predicted their choices better than one shared model. That study used different models from this one.",
  },
];

export default function About() {
  return (
    <>
      <header>
        <a className="wordmark" href="/">
          <TasteMark />
          taste lab
        </a>
        <nav>
          <a href={"/" + studyHash}>play</a>
        </nav>
      </header>
      <main className="about">
        <h1>Can a few picks predict your taste?</h1>
        <p>
          Taste Lab shows you pairs of art prints, websites, drink cans, record
          sleeves, tickets and magazine spreads. You pick the one you like. Then
          it predicts which unseen designs you’ll choose, and you find out if it
          was right.
        </p>
        <section>
          <h2>How it works</h2>
          <p>
            Each design is described by seven traits, such as light or dark and
            serif or sans. A small logistic regression learns how much each
            trait matters to you. It compares those traits and never looks at
            the image itself. There is no language model.
          </p>
          <p>
            Predictions are locked before the test starts, and your test votes
            never train the model. Afterward you can export your taste as a
            TASTE.md brief for a designer or coding agent.
          </p>
        </section>
        <section>
          <h2>Dropping your own</h2>
          <p>
            You can also <a href="/drop">drop sites and images you love</a>.
            Your browser measures their colors. For a site, it also reads the
            fonts, sizes and layout from the page’s code. Then six questions ask
            what you like about them. This doesn’t use the model or change your
            saved study.
          </p>
        </section>
        <section>
          <h2>The research behind it</h2>
          <ul>
            {papers.map((paper) => (
              <li key={paper.href}>
                <h3>{paper.use}</h3>
                <p>{paper.note}</p>
                <a href={paper.href} target="_blank" rel="noopener noreferrer">
                  <span>
                    <cite>{paper.title}</cite> · {paper.by}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2>What it can’t tell you</h2>
          <p>
            These papers support the method. They don’t validate Taste Lab,
            which hasn’t been tested in a study with real people. In
            simulations, it predicted 65–67% of choices after 8 pairs and 70–73%
            after 24, where always picking the same side gets about 50%.
          </p>
          <p>
            Your profile name is a playful reading of your picks, not a
            personality type.
          </p>
        </section>
        <section>
          <h2>With thanks</h2>
          <p>
            Six styles in Taste Studio were inspired by{" "}
            <a href="https://github.com/bergside/awesome-design-skills">
              awesome-design-skills
            </a>
            , an open collection by Bergside. The looks named after sites are
            our own reading of their public pages. Those companies have no part
            in Taste Lab.
          </p>
        </section>
        <section>
          <h2>Your data</h2>
          <p>
            Your votes, the images you add and your Studio profiles stay in your
            browser. No account is needed. If you add a link, our server reads
            that page and Microlink takes its picture. We don’t save either.
            {analyticsConfigured &&
              " Usage analytics count which features get used, never which designs you pick. Turn them off under Options."}
          </p>
        </section>
      </main>
      <footer>
        <Links />
      </footer>
    </>
  );
}
