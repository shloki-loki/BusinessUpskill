import PageHead from "./PageHead";

export default function ComingSoon({
  kicker,
  title,
  standfirst,
  lede,
  plan,
}: {
  kicker: string;
  title: string;
  standfirst: string;
  lede: string;
  plan: string[];
}) {
  return (
    <>
      <PageHead kicker={kicker} title={title} standfirst={standfirst} />
      <div className="notice">
        <p className="notice__lede">{lede}</p>
        <ul className="plan-list">
          {plan.map((p, i) => (
            <li key={p}>
              <span className="mono">{String(i + 1).padStart(2, "0")}</span>
              <span>{p}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
