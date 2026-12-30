import {
  report,
  decision,
  percent,
  stagesOf,
  examOf,
  type Session,
} from "../lib/study";
import { briefs } from "../lib/gallery";
export function Score({ session }: { session: Session }) {
  const { final, baseline, stages } = report(session);
  if (!final)
    return (
      <p>
        No scored predictions. Every held-out comparison was tied or skipped.
      </p>
    );
  return (
    <section className="score">
      <h2>AI prediction accuracy</h2>
      <strong>{percent(final.accuracy)}</strong>
      <p>
        {final.hits} of {final.n} decisive test choices matched. Always picking
        A matched {baseline!.hits} of {final.n}.
      </p>
      <p>
        95% Wilson interval {final.interval.map(percent).join("–")}. With so few
        pairs, the estimate is uncertain.
      </p>
      <details>
        <summary>Check the predictions</summary>
        <p>
          Accuracy on the same unseen designs after{" "}
          {stagesOf(session)
            .map((k, i) => `${k} comparisons (${percent(stages[i]!.accuracy)})`)
            .join(", ")}
          .
        </p>
        <p>
          Mean confidence {percent(final.confidence)} vs.{" "}
          {percent(final.accuracy)} correct. Brier score{" "}
          {final.brier.toFixed(3)} vs. 0.250 for even odds. Lower is better.
          Ties and skips don’t count.
        </p>
        <table>
          <thead>
            <tr>
              <th>Brief</th>
              <th>Locked pick</th>
              <th>Your vote</th>
            </tr>
          </thead>
          <tbody>
            {examOf(session).map(({ id }, i) => {
              const p = session.lock![2][i];
              return (
                <tr key={id}>
                  <td>{briefs[id][0]}</td>
                  <td>
                    {decision(p).toUpperCase()} · {percent(Math.max(p, 1 - p))}
                  </td>
                  <td>{session.answers[i].toUpperCase()}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </details>
    </section>
  );
}
