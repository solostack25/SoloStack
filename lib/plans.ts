// 2027 UnitedHealthcare medical plans (in-network) and a simple yearly cost model.
// Sources: 2027 UHC benefit summaries (ETOL, ETQB, EIUP), EPO EUGC SBC, 2027 contribution sheet.
// Costs are estimates for comparing plans, not quotes.

export type Tier = "EE" | "ES" | "EC" | "EF";
export type PlanId = "EUGC" | "ETQB" | "EIUP" | "ETOL";

export const TIERS: { id: Tier; label: string }[] = [
  { id: "EE", label: "Just me" },
  { id: "ES", label: "Me + spouse" },
  { id: "EC", label: "Me + kid(s)" },
  { id: "EF", label: "Whole family" },
];

/** Services a person can use, with the typical in-network bill we assume for each. */
export const SERVICES = {
  pcp: { label: "Primary care visits", unit: "visits / yr", bill: 170, max: 24 },
  spec: { label: "Specialist visits", unit: "visits / yr", bill: 250, max: 24 },
  therapy: { label: "Therapy / counseling", unit: "sessions / yr", bill: 150, max: 52 },
  urgent: { label: "Urgent care", unit: "trips / yr", bill: 185, max: 12 },
  er: { label: "Emergency room", unit: "visits / yr", bill: 2600, max: 6 },
  lab: { label: "Labs & x-rays", unit: "tests / yr", bill: 150, max: 24 },
  mri: { label: "MRI / CT scans", unit: "scans / yr", bill: 1200, max: 6 },
  pt: { label: "Physical therapy", unit: "sessions / yr", bill: 120, max: 40 },
  rx1: { label: "Generic prescriptions", unit: "fills / yr", bill: 10, max: 60 },
  rx2: { label: "Brand prescriptions", unit: "fills / yr", bill: 35, max: 60 },
  surgery: { label: "Outpatient surgery", unit: "procedures", bill: 6000, max: 3 },
  hospital: { label: "Hospital stay", unit: "admissions", bill: 30000, max: 3 },
  delivery: { label: "Having a baby (delivery)", unit: "births", bill: 12000, max: 1 },
  kidSick: { label: "Kids' sick visits (under 19)", unit: "visits / yr", bill: 170, max: 30 },
} as const;
export type ServiceId = keyof typeof SERVICES;
export type Usage = Record<ServiceId, number>;

export const EMPTY_USAGE: Usage = {
  pcp: 0, spec: 0, therapy: 0, urgent: 0, er: 0, lab: 0, mri: 0, pt: 0,
  rx1: 0, rx2: 0, surgery: 0, hospital: 0, delivery: 0, kidSick: 0,
};

// How a plan charges for a service: a flat copay, the bill subject to deductible + coinsurance,
// or a copay first and then the rest subject to deductible + coinsurance.
type Rule = { kind: "copay"; amt: number } | { kind: "ded" } | { kind: "copayDed"; amt: number };
const copay = (amt: number): Rule => ({ kind: "copay", amt });
const ded: Rule = { kind: "ded" };

export type Plan = {
  id: PlanId;
  name: string;
  type: string;
  network: string;
  color: string;
  perPaycheck: Record<Tier, number>; // semi-monthly, pre-tax
  deductible: [number, number]; // individual, family
  oopMax: [number, number];
  coinsurance: number;
  outOfNetwork: boolean;
  referrals: boolean;
  rules: Record<ServiceId, Rule>;
  blurb: string;
};

export const PLANS: Plan[] = [
  {
    id: "EUGC", name: "EPO EUGC", type: "EPO", network: "Choice Plus", color: "#a78bfa",
    perPaycheck: { EE: 61.63, ES: 271.17, EC: 342.05, EF: 591.65 },
    deductible: [1000, 2000], oopMax: [8150, 16300], coinsurance: 0.2, outOfNetwork: false, referrals: false,
    rules: { pcp: copay(15), spec: copay(100), therapy: copay(30), urgent: copay(25), er: { kind: "copayDed", amt: 400 },
      lab: ded, mri: ded, pt: copay(15), rx1: copay(10), rx2: copay(35), surgery: ded, hospital: ded, delivery: ded, kidSick: copay(0) },
    blurb: "Lowest paycheck cost, highest out-of-pocket max. In-network only.",
  },
  {
    id: "ETQB", name: "PPO ETQB", type: "PPO", network: "Choice Plus", color: "#2dd4bf",
    perPaycheck: { EE: 94.71, ES: 343.94, EC: 403.24, EF: 697.49 },
    deductible: [1000, 2000], oopMax: [7150, 14300], coinsurance: 0.2, outOfNetwork: true, referrals: false,
    rules: { pcp: copay(10), spec: copay(80), therapy: copay(30), urgent: copay(25), er: { kind: "copayDed", amt: 300 },
      lab: copay(40), mri: copay(500), pt: copay(10), rx1: copay(10), rx2: copay(35), surgery: ded, hospital: ded, delivery: ded, kidSick: copay(0) },
    blurb: "Low premium PPO with out-of-network coverage (50% after a $5,000 deductible).",
  },
  {
    id: "EIUP", name: "HMO EIUP", type: "HMO", network: "Navigate", color: "#fb923c",
    perPaycheck: { EE: 136.36, ES: 435.58, EC: 480.30, EF: 830.78 },
    deductible: [0, 0], oopMax: [2500, 5000], coinsurance: 0, outOfNetwork: false, referrals: true,
    rules: { pcp: copay(10), spec: copay(30), therapy: copay(30), urgent: copay(50), er: copay(500),
      lab: copay(0), mri: copay(500), pt: copay(30), rx1: copay(10), rx2: copay(35), surgery: copay(500), hospital: copay(0), delivery: copay(0), kidSick: copay(0) },
    blurb: "No deductible and $0 hospital stays. Narrower network, referrals required.",
  },
  {
    id: "ETOL", name: "PPO ETOL", type: "PPO", network: "Choice Plus", color: "#60a5fa",
    perPaycheck: { EE: 227.25, ES: 635.53, EC: 648.45, EF: 1121.63 },
    deductible: [500, 1000], oopMax: [2000, 4000], coinsurance: 0, outOfNetwork: true, referrals: false,
    rules: { pcp: copay(25), spec: copay(50), therapy: copay(25), urgent: copay(50), er: copay(500),
      lab: copay(0), mri: ded, pt: copay(25), rx1: copay(10), rx2: copay(35), surgery: ded, hospital: ded, delivery: ded, kidSick: copay(0) },
    blurb: "Richest coverage: lowest out-of-pocket max and out-of-network at 30%. Highest premium.",
  },
];

export type Result = {
  plan: Plan;
  premiums: number;
  care: number;
  total: number;
  worstCase: number;
  hitOopMax: boolean;
};

/**
 * One person's year of care under a plan. Kids' sick visits are $0 PCP visits on every plan.
 * All other usage is treated as one person, so the individual deductible and out-of-pocket max apply.
 */
export function priceYear(plan: Plan, tier: Tier, usage: Usage): Result {
  const family = tier !== "EE";
  const dedLimit = plan.deductible[0];
  const oopLimit = plan.oopMax[0];
  let dedPaid = 0;
  let care = 0;

  (Object.keys(usage) as ServiceId[]).forEach((id) => {
    const n = Math.max(0, Math.round(usage[id]));
    const bill = SERVICES[id].bill;
    const rule = plan.rules[id];
    for (let i = 0; i < n; i++) {
      let pay = 0;
      if (rule.kind === "copay") {
        pay = id === "rx1" || id === "rx2" ? Math.min(rule.amt, bill) : rule.amt;
      } else {
        let rest = bill;
        if (rule.kind === "copayDed") { pay = rule.amt; rest = bill - rule.amt; }
        const d = Math.max(0, Math.min(rest, dedLimit - dedPaid));
        dedPaid += d;
        pay += d + (rest - d) * plan.coinsurance;
      }
      care += pay;
    }
  });

  const hitOopMax = care >= oopLimit;
  care = Math.min(care, oopLimit);
  const premiums = plan.perPaycheck[tier] * 24;
  const worstCase = premiums + plan.oopMax[family ? 1 : 0];
  return { plan, premiums, care, total: premiums + care, worstCase, hitOopMax };
}

/** Health situations a visitor can tick. Each adds typical yearly usage. */
export const ISSUES: { id: string; label: string; adds: Partial<Usage>; note?: string }[] = [
  { id: "checkups", label: "Just routine checkups", adds: { pcp: 1 } },
  { id: "colds", label: "I get sick a few times a year", adds: { pcp: 2, urgent: 1, rx1: 2 } },
  { id: "diabetes", label: "Diabetes", adds: { pcp: 4, spec: 2, lab: 4, rx1: 12, rx2: 12 } },
  { id: "bp", label: "High blood pressure / cholesterol", adds: { pcp: 3, lab: 2, rx1: 24 } },
  { id: "asthma", label: "Asthma or allergies", adds: { pcp: 2, spec: 2, rx2: 12, urgent: 1 } },
  { id: "mental", label: "Therapy or counseling", adds: { therapy: 24, rx1: 12 } },
  { id: "back", label: "Back, knee or joint pain", adds: { pcp: 1, spec: 2, mri: 1, pt: 12 } },
  { id: "brandRx", label: "Expensive brand-name medication", adds: { rx2: 12 } },
  { id: "surgery", label: "Planned outpatient surgery", adds: { spec: 2, mri: 1, surgery: 1, pt: 8 } },
  { id: "hospital", label: "Expecting a hospital stay", adds: { er: 1, hospital: 1, spec: 4, lab: 4 } },
  { id: "pregnant", label: "Pregnant or planning a baby", adds: { lab: 3, delivery: 1, pcp: 1 }, note: "Prenatal office visits are $0 on every plan." },
  { id: "kids", label: "Young kids who get sick a lot", adds: { kidSick: 8, urgent: 2, rx1: 6 } },
  { id: "accident", label: "Accident-prone / sports injuries", adds: { er: 1, lab: 2, spec: 2, pt: 6 } },
];

export function usageFromIssues(selected: string[]): Usage {
  const u: Usage = { ...EMPTY_USAGE };
  for (const issue of ISSUES) {
    if (!selected.includes(issue.id)) continue;
    (Object.keys(issue.adds) as ServiceId[]).forEach((k) => { u[k] = Math.min(SERVICES[k].max, u[k] + (issue.adds[k] ?? 0)); });
  }
  return u;
}
