import Link from "next/link";
import ExercisePanel from "../components/ExercisePanel";
import Heatmap from "../components/lvl/Heatmap";
import Nav from "../components/lvl/Nav";
import exercise from "../data/exercise.json";
import { profile } from "../data/site";

export const metadata = {
  title: "Training",
  description:
    "Where Arthur Hinton runs and rides: a heatmap of every GPS activity from his Garmin, plus his training year by year.",
  alternates: { canonical: "/training" },
};

/* The full training page: the heatmap with every place and filter, and the
   year-by-year numbers under it. The homepage shows a small preview. */
export default function Training() {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Australia/Melbourne" });
  return (
    <main className="lvl">
      <Nav
        name={profile.name}
        links={[
          { href: "/#places", label: "Places" },
          { href: "/#numbers", label: "Numbers" },
          { href: "/work", label: "Work" },
          { href: "/writing", label: "Writing" },
        ]}
        cta={{ href: "/#contact", label: "Say hi" }}
      />

      <section className="lvl-sec lvl-page-head">
        <div className="lvl-wrap">
          <p className="lvl-label">Training</p>
          <h1 className="lvl-h1">Where I run and ride.</h1>
          <p className="lvl-soft lvl-page-lede">
            Every GPS activity from my Garmin, added up. Pick a place, or filter to running or riding.
          </p>
        </div>
      </section>

      <section className="lvl-sec lvl-sec-tight">
        <div className="lvl-wrap">
          <Heatmap />
        </div>
      </section>

      <section className="lvl-sec lvl-band">
        <div className="lvl-wrap">
          <p className="lvl-label">Year by year</p>
          <div className="lvl-card">
            <ExercisePanel data={exercise} today={today} />
          </div>
        </div>
      </section>

      <footer className="lvl-foot">
        <div className="lvl-wrap lvl-foot-row">
          <span className="lvl-mono">© {new Date().getFullYear()} {profile.name}</span>
          <Link href="/" className="lvl-mono">
            ← Home
          </Link>
        </div>
      </footer>
    </main>
  );
}
