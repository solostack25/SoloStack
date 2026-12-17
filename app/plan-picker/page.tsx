import type { Metadata } from "next";
import Link from "next/link";
import PlanPicker from "@/components/PlanPicker";
import "./plan-picker.css";

export const metadata: Metadata = {
  title: "Health Plan Picker",
  description:
    "Tell us what's going on with your health this year and see which 2027 UHC medical plan costs you the least, premiums and care together.",
};

export default function PlanPickerPage() {
  return (
    <>
      <section className="container sb-hero" style={{ paddingBottom: 24 }}>
        <p className="eyebrow">Benefits tool · 2027 UHC medical plans</p>
        <h1 className="h1" style={{ fontSize: "clamp(40px, 5.5vw, 76px)" }}>
          Which plan is <span className="accent">best for you?</span>
        </h1>
        <p className="lead" style={{ marginTop: 20 }}>
          Pick what&rsquo;s going on with your health this year. We price your whole year on all four plans:
          what comes out of your paycheck, plus what you pay when you get care. Nothing you enter leaves your browser.
        </p>
      </section>

      <PlanPicker />

      <section className="container pp-foot">
        <p>
          <strong>How this works.</strong> In-network costs from the 2027 UHC benefit summaries and contribution sheet,
          with typical bills: primary care $170, specialist $250, urgent care $185, ER $2,600, lab or x-ray $150,
          MRI $1,200, physical therapy $120, outpatient surgery $6,000, hospital stay $30,000, delivery $12,000.
          Care is priced as one person, so the individual deductible and out-of-pocket max apply. Real prices vary by
          provider. This is an estimate to compare plans, not a quote or benefits advice; the plan documents govern.
        </p>
        <p>
          Built by SoloStack. Want a tool like this for your own team&rsquo;s benefits?{" "}
          <Link href="/contact">Book a consult</Link>.
        </p>
      </section>
    </>
  );
}
