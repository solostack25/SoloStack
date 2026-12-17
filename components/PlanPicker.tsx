"use client";

import { useMemo, useState } from "react";
import {
  EMPTY_USAGE, ISSUES, PLANS, SERVICES, TIERS,
  priceYear, usageFromIssues,
  type PlanId, type ServiceId, type Tier, type Usage,
} from "@/lib/plans";

const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const money2 = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function PlanPicker() {
  const [tier, setTier] = useState<Tier>("EE");
  const [issues, setIssues] = useState<string[]>(["checkups"]);
  const [usage, setUsage] = useState<Usage>(() => usageFromIssues(["checkups"]));
  const [tweaked, setTweaked] = useState(false);
  const [needOON, setNeedOON] = useState(false);
  const [noReferrals, setNoReferrals] = useState(false);

  const toggleIssue = (id: string) => {
    const next = issues.includes(id) ? issues.filter((x) => x !== id) : [...issues, id];
    setIssues(next);
    setUsage(usageFromIssues(next));
    setTweaked(false);
  };

  const setCount = (id: ServiceId, n: number) => {
    setUsage((u) => ({ ...u, [id]: Math.max(0, Math.min(SERVICES[id].max, n)) }));
    setTweaked(true);
  };

  const reset = () => {
    setIssues([]);
    setUsage({ ...EMPTY_USAGE });
    setTweaked(false);
  };

  const { ranked, excluded } = useMemo(() => {
    const all = PLANS.map((p) => priceYear(p, tier, usage));
    const excluded: { id: PlanId; why: string }[] = [];
    const ok = all.filter((r) => {
      if (needOON && !r.plan.outOfNetwork) { excluded.push({ id: r.plan.id, why: "no out-of-network coverage" }); return false; }
      if (noReferrals && r.plan.referrals) { excluded.push({ id: r.plan.id, why: "requires referrals" }); return false; }
      return true;
    });
    ok.sort((a, b) => a.total - b.total);
    return { ranked: ok, excluded };
  }, [tier, usage, needOON, noReferrals]);

  const best = ranked[0];
  const second = ranked[1];
  const max = Math.max(...ranked.map((r) => r.total), 1);
  const gap = best && second ? second.total - best.total : 0;

  const reasons: string[] = [];
  if (best) {
    const p = best.plan;
    if (second) reasons.push(`Saves about ${money(gap)} a year over the ${second.plan.name}.`);
    if (best.hitOopMax) reasons.push(`You'd likely hit its ${money(p.oopMax[0])} out-of-pocket max, so a bad year can't cost more than this.`);
    else if (p.id === "EUGC" || p.id === "ETQB") reasons.push(`Its low premium outweighs the ${money(p.deductible[0])} deductible at your level of care.`);
    if (p.id === "EIUP") reasons.push("No deductible, and hospital stays and deliveries cost $0.");
    if (p.id === "ETOL") reasons.push("Its low out-of-pocket max protects you when care gets expensive.");
    if (gap < 300 && second) reasons.push(`It's a close call: within ${money(gap)} of the ${second.plan.name}.`);
  }

  const warnings: string[] = [];
  if (best?.plan.id === "EIUP") warnings.push("Check that your doctors and hospital are in UHC's Navigate network. You'll need a referral for each specialist.");
  if (best && !best.plan.outOfNetwork) warnings.push(`${best.plan.name} covers no out-of-network care except emergencies.`);
  if (best?.plan.id === "EUGC") warnings.push("Specialists cost $50 in UHC's designated network, $100 outside it. This estimate uses $100.");
  const pregnant = issues.includes("pregnant");
  if (pregnant && tier === "EE") warnings.push("Adding a newborn usually moves you to a family tier mid-year, which raises the premium.");

  return (
    <div className="pp container">
      <div className="pp-inputs">
        <fieldset className="pp-step">
          <legend><span className="pp-num">01</span> Who&rsquo;s covered?</legend>
          <div className="pp-seg" role="group" aria-label="Coverage tier">
            {TIERS.map((t) => (
              <button key={t.id} type="button" className="pp-pill" aria-pressed={tier === t.id} onClick={() => setTier(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="pp-step">
          <legend><span className="pp-num">02</span> What&rsquo;s going on with your health this year?</legend>
          <p className="pp-hint">Pick everything that applies. Each one adds typical visits, tests and prescriptions.</p>
          <div className="pp-issues">
            {ISSUES.map((i) => (
              <button key={i.id} type="button" className="pp-issue" aria-pressed={issues.includes(i.id)} onClick={() => toggleIssue(i.id)}>
                <span className="pp-check" aria-hidden="true">{issues.includes(i.id) ? "✓" : "+"}</span>
                {i.label}
              </button>
            ))}
          </div>
          {pregnant && <p className="pp-hint">Prenatal office visits are $0 on every plan.</p>}
        </fieldset>

        <fieldset className="pp-step">
          <legend><span className="pp-num">03</span> Any must-haves?</legend>
          <label className="pp-toggle">
            <input type="checkbox" checked={needOON} onChange={(e) => setNeedOON(e.target.checked)} />
            <span>I need to keep a doctor who&rsquo;s out of network, or get care away from home</span>
          </label>
          <label className="pp-toggle">
            <input type="checkbox" checked={noReferrals} onChange={(e) => setNoReferrals(e.target.checked)} />
            <span>I want to see specialists without a referral</span>
          </label>
        </fieldset>

        <details className="pp-step pp-fine">
          <summary><span className="pp-num">04</span> Fine-tune the numbers {tweaked && <em>(edited)</em>}</summary>
          <p className="pp-hint">Your estimated care for the year. Change any count to match what you expect.</p>
          <div className="pp-grid">
            {(Object.keys(SERVICES) as ServiceId[]).map((id) => (
              <div key={id} className="pp-row">
                <label htmlFor={`pp-${id}`}>
                  {SERVICES[id].label}
                  <small>{SERVICES[id].unit} · ~{money(SERVICES[id].bill)} each</small>
                </label>
                <div className="pp-stepper">
                  <button type="button" aria-label={`Fewer ${SERVICES[id].label}`} onClick={() => setCount(id, usage[id] - 1)}>−</button>
                  <input id={`pp-${id}`} type="number" inputMode="numeric" min={0} max={SERVICES[id].max}
                    value={usage[id]} onChange={(e) => setCount(id, Number(e.target.value) || 0)} />
                  <button type="button" aria-label={`More ${SERVICES[id].label}`} onClick={() => setCount(id, usage[id] + 1)}>+</button>
                </div>
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>Clear everything</button>
        </details>
      </div>

      <aside className="pp-result" aria-live="polite">
        {best ? (
          <>
            <div className="pp-best" style={{ ["--c" as string]: best.plan.color }}>
              <p className="pp-label">Best fit for you</p>
              <h2 className="pp-best-name">{best.plan.name}</h2>
              <p className="pp-best-total">{money(best.total)}<span> / year, all in</span></p>
              <p className="pp-best-split">
                {money2(best.plan.perPaycheck[tier])} per paycheck · ~{money(best.care)} in care costs
              </p>
              <ul className="pp-reasons">{reasons.map((r) => <li key={r}>{r}</li>)}</ul>
            </div>

            <div className="pp-rank">
              <p className="pp-label">Every plan, your year</p>
              {ranked.map((r) => (
                <div key={r.plan.id} className="pp-bar" style={{ ["--c" as string]: r.plan.color }}>
                  <div className="pp-bar-top">
                    <span>{r.plan.name}</span>
                    <strong>{money(r.total)}</strong>
                  </div>
                  <div className="pp-track">
                    <span className="pp-prem" style={{ width: `${(r.premiums / max) * 100}%` }} />
                    <span className="pp-care" style={{ width: `${(r.care / max) * 100}%` }} />
                  </div>
                  <div className="pp-bar-sub">
                    {money(r.premiums)} premiums + {money(r.care)} care · worst case {money(r.worstCase)}
                  </div>
                </div>
              ))}
              <div className="pp-legend"><span className="pp-prem" /> Premiums <span className="pp-care" /> Your cost for care</div>
              {excluded.map((x) => (
                <p key={x.id} className="pp-excluded">{PLANS.find((p) => p.id === x.id)!.name} left out: {x.why}.</p>
              ))}
            </div>

            {warnings.length > 0 && (
              <div className="pp-warn">
                <p className="pp-label">Before you enroll</p>
                <ul>{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
              </div>
            )}
          </>
        ) : (
          <div className="pp-best"><p>No plan meets both must-haves. Out-of-network coverage is only on the PPOs, which need no referrals, so untick one.</p></div>
        )}
      </aside>
    </div>
  );
}
