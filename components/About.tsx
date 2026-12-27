export default function About() {
  return (
    <section id="about" className="section-shell scroll-mt-16 pt-16">
      <div className="lg:w-[40%]">
        <div className="section-kicker"><span>02</span>Behind the build</div>
        <h2 className="section-title mt-2">Good software should feel human</h2>
        <div className="terminal-card mt-4 font-mono text-sm">
          <div className="mb-3 flex gap-2"><span /><span /><span /></div>
          <p><b>&gt;</b> huy.location</p>
          <p className="terminal-answer">Vietnam / GMT+7</p>
          <p className="mt-3"><b>&gt;</b> huy.focus</p>
          <p className="terminal-answer">web · mobile</p>
        </div>
      </div>
    </section>
  );
}
