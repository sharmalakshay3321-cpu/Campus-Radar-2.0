import { stages } from "./gatherStorage";

export function Proposal({ post }) {
  const sections = [
    ["Problem",post.problemStatement], ["Proposed solution",post.proposedSolution],
    ["Expected impact",post.expectedImpact],
  ].filter(([,value]) => value);
  if (!sections.length) return null;
  return <div className="gather-proposal">
    {sections.map(([label,value])=><section key={label}><h3>{label}</h3><p>{value}</p></section>)}
  </div>;
}

export function PitchProgress({ post }) {
  const current = Object.keys(stages).indexOf(post.status);
  return <section className="gather-progress">
    <h2>Pitch progress</h2>
    <ol>{Object.entries(stages).map(([key,label],i)=><li key={key} data-position={i<current ? "earlier" : i===current ? "current" : "later"} aria-current={i===current ? "step" : undefined}>
      <small>{i===current ? "Current stage" : i<current ? "Earlier stage" : "Later stage"}</small>{label}
    </li>)}</ol>
    {post.status === "MADE_HAPPEN" && <p>Reported by the Pitch author.</p>}
  </section>;
}
