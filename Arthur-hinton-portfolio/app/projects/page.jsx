import Face3D from "../components/Face3D";
import ProjectStage from "../components/ProjectStage";
import WorldNav from "../components/WorldNav";
import { profile } from "../data/site";
import { getProjects } from "../lib/github";

export const revalidate = 3600;
export const metadata = {
  title: "Projects",
  description:
    "Open-source tools Arthur Hinton has built: Mac apps for dictation, meeting notes, screenshots and wallpapers, a local SEO crawler, and more.",
  alternates: { canonical: "/projects" },
};

export default async function Projects() {
  const projects = await getProjects();
  return (
    <div className="world world-projects">
      <Face3D className="face3d" icons={projects.map((p) => p.icon)} />

      <div className="proj-layer">
        <WorldNav current="projects" />

        <main className="proj-main">
          <ProjectStage items={projects}>
            <p className="proj-kicker">04 — The deep end</p>
            <h1 className="proj-title">
              Things I&apos;ve built<span className="proj-dot">.</span>
            </h1>
            <p className="proj-intro">
              {String(projects.length).padStart(2, "0")} tools, all open source, all made because I
              wanted them to exist. Scroll to go through them one at a time.
            </p>
          </ProjectStage>
        </main>

        <footer className="proj-foot">
          <a href="/">↺ Back to the start</a>
          <a href={profile.github} target="_blank" rel="noopener noreferrer">
            Everything on GitHub ↗
          </a>
        </footer>
      </div>
    </div>
  );
}
