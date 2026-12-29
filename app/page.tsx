import { existsSync } from "node:fs";
import { join } from "node:path";
import Globe from "@/components/Globe";
import Hero from "@/components/Hero";
import WorkShowcase from "@/components/WorkShowcase";
import About from "@/components/About";
import Contact from "@/components/Contact";
import ConnectedSignals from "@/components/ConnectedSignals";
import styles from "./page.module.css";

export default function Home() {
  // Publish by placing the final PDF in public/ before building the site.
  const cvFile = "MaxBoy-CV.pdf";
  const cvUrl = existsSync(join(process.cwd(), "public", cvFile)) ? `/${cvFile}` : null;

  return (
    <main className="orbital-page min-h-screen overflow-hidden text-white">
      <div className="noise" />
      <nav className="portfolio-nav fixed inset-x-0 top-0 z-50">
        <div className="section-shell flex h-16 items-center justify-end sm:justify-between">
          <a
            href="#top"
            className={`${styles.brand} hidden items-center font-semibold uppercase tracking-[0.22em] text-slate-300 sm:flex`}
            aria-label="Portfolio by MaxBoy, back to top"
            data-author="BY MAXBOY"
          >
            <span>Portfolio</span>
          </a>
          <div className="flex items-center gap-6 text-xs font-semibold uppercase tracking-[0.16em] text-slate-300 sm:gap-9">
            <a className="nav-link" href="#work">Work</a>
            <a className="nav-link" href="#about">About</a>
            <a className="nav-link" href="#contact">Contact</a>
          </div>
        </div>
      </nav>

      <ConnectedSignals>
        <div id="top" className="section-shell relative flex flex-col pt-28 lg:flex-row">
          <div className="orbital-sky" aria-hidden="true">
            <i /><i /><i /><i /><i /><i />
          </div>
          <Hero cvUrl={cvUrl} />
          <div className="relative mt-10 flex w-full items-center justify-center lg:mt-0 lg:w-[46%]">
            <div className="absolute -right-3 top-1/2 hidden -translate-y-1/2 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.2em] text-slate-600 xl:block [writing-mode:vertical-rl]">16.0544° N · 108.2022° E · Signal active</div>
            <Globe />
          </div>
        </div>
        <WorkShowcase />
      </ConnectedSignals>
      <About />
      <Contact />
    </main>
  );
}
