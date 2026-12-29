import Image from "next/image";
import { FaArrowUp, FaFacebookF, FaGithub, FaInstagram, FaLinkedinIn, FaTwitter } from "react-icons/fa";

const links = [
  ["GitHub", "https://github.com/MaxBoiz", FaGithub, "github"],
  // TODO: Replace "#" with your LinkedIn profile URL when it is available.
  ["LinkedIn", "#", FaLinkedinIn, "linkedin"],
  ["Facebook", "https://www.facebook.com/HuyMeowMeow", FaFacebookF, "facebook"],
  ["Instagram", "https://www.instagram.com/huylovemeow/", FaInstagram, "instagram"],
  ["X / Twitter", "https://x.com/kingzofd", FaTwitter, "x"],
] as const;

export default function Contact() {
  return (
    <section id="contact" className="relative scroll-mt-16">
      <div className="section-shell contact-heading relative">
        <div className="orbital-dawn" aria-hidden="true">
          <Image src="/orbit/sunrise.webp" alt="" fill unoptimized loading="lazy" />
        </div>
        <div className="section-kicker"><span>03</span>Open channel</div>
        <h2 className="section-title mt-1">
          Have an idea worth building?
        </h2>
      </div>
      <div className="section-shell relative z-10 flex flex-wrap gap-3 pb-5 sm:justify-end">
        {links.map(([label, href, Icon, brand]) => (
          <a
            key={label}
            href={href === "#" ? undefined : href}
            role={href === "#" ? "link" : undefined}
            aria-disabled={href === "#" || undefined}
            target={href === "#" ? undefined : "_blank"}
            rel={href === "#" ? undefined : "noreferrer"}
            aria-label={href === "#" ? `${label} unavailable` : label}
            className={`contact-link contact-link-${brand}`}
          >
            <span className="contact-link-signal" aria-hidden="true" />
            <Icon className="contact-link-icon" /><span>{label}</span>
            <span className="contact-link-status" aria-hidden="true"><i />{href === "#" ? "Coming soon" : "Signal // Connect"}</span>
          </a>
        ))}
      </div>
      <footer className="section-shell relative z-10 flex flex-col gap-4 border-t border-white/[0.08] py-7 text-[11px] uppercase tracking-[0.16em] text-slate-400 sm:flex-row sm:items-center sm:justify-between">
        <span>© 2026 MaxBoy · Designed & engineered in Vietnam</span>
        <a href="#top" className="orbit-return flex items-center gap-2">
          <span className="orbit-return-copy">
            <span>Back to orbit</span>
            <span aria-hidden="true">03 · 02 · 01</span>
          </span>
          <FaArrowUp />
        </a>
      </footer>
    </section>
  );
}
