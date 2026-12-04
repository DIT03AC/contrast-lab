import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeftRight, Check, Copy, Eye, Plus, Wand2, X } from "lucide-react";
import { AnimatedShinyText } from "@/components/ui/animated-shiny-text";
import { BlurFade } from "@/components/ui/blur-fade";
import { BorderBeam } from "@/components/ui/border-beam";
import { DotPattern } from "@/components/ui/dot-pattern";
import { MagicCard } from "@/components/ui/magic-card";
import { NumberTicker } from "@/components/ui/number-ticker";
import { TextAnimate } from "@/components/ui/text-animate";
import ClickSpark from "@/components/ClickSpark";
import { checks, contrast, grade, nearestPassing, normalizeHex, simulate, visions, type Vision } from "@/lib/color";
import { cn } from "@/lib/utils";

const DEFAULT_PALETTE = ["#0b0f17", "#f1f5f9", "#22c55e", "#3b82f6", "#f59e0b", "#e11d48"];

function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  const fg = normalizeHex(p.get("fg") ?? "") ?? "#7c8798";
  const bg = normalizeHex(p.get("bg") ?? "") ?? "#0b0f17";
  const palette = (p.get("p") ?? "").split(",").map(normalizeHex).filter((c): c is string => !!c);
  return { fg, bg, palette: palette.length >= 2 ? palette : DEFAULT_PALETTE };
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const id = `field-${label.toLowerCase()}`;
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
        {label}
      </label>
      <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/60 p-2 pr-3">
        <input
          type="color"
          aria-label={`${label} colour picker`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="size-12 shrink-0"
        />
        <input
          id={id}
          value={draft}
          spellCheck={false}
          onChange={(e) => {
            setDraft(e.target.value);
            const hex = normalizeHex(e.target.value);
            if (hex) onChange(hex);
          }}
          onBlur={() => setDraft(value)}
          className="w-full min-w-0 bg-transparent font-mono text-lg tracking-wide uppercase outline-none"
        />
      </div>
    </div>
  );
}

function Badge({ pass }: { pass: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex min-w-16 items-center justify-center gap-1 rounded-full px-2.5 py-1 font-mono text-xs font-semibold",
        pass ? "bg-primary/15 text-primary" : "bg-fail/15 text-fail",
      )}
    >
      {pass ? <Check className="size-3.5" aria-hidden /> : <X className="size-3.5" aria-hidden />}
      {pass ? "Pass" : "Fail"}
    </span>
  );
}

function Preview({ fg, bg, vision }: { fg: string; bg: string; vision: Vision }) {
  const f = simulate(fg, vision);
  const b = simulate(bg, vision);
  return (
    <motion.div
      layout
      className="grid h-full gap-4 rounded-xl p-6 transition-colors duration-300 sm:p-8"
      style={{ background: b, color: f }}
    >
      <p className="font-mono text-xs tracking-widest uppercase opacity-80">Preview · {visions.find((v) => v.id === vision)?.label}</p>
      <h3 className="text-3xl leading-tight font-semibold tracking-tight">The quick brown fox jumps.</h3>
      <p className="max-w-prose text-base leading-relaxed">
        Body copy at 16px. If this line is hard to read here, it will be harder on a phone in the sun.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <span className="rounded-lg px-4 py-2 text-sm font-semibold" style={{ background: f, color: b }}>
          Primary button
        </span>
        <span className="rounded-lg border-2 px-4 py-2 text-sm font-semibold" style={{ borderColor: f }}>
          Outline
        </span>
        <Eye aria-hidden className="size-6" />
      </div>
    </motion.div>
  );
}

function Matrix({ palette, vision, onRemove }: { palette: string[]; vision: Vision; onRemove: (c: string) => void }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full border-collapse font-mono text-xs">
        <caption className="sr-only">Contrast ratio of every text colour (columns) on every background (rows)</caption>
        <thead>
          <tr>
            <th className="sticky left-0 bg-card p-3 text-left font-normal text-muted-foreground">bg ↓ / text →</th>
            {palette.map((c) => (
              <th key={c} scope="col" className="min-w-24 bg-card p-2 font-normal">
                <span className="flex items-center justify-center gap-1.5">
                  <span className="size-3 rounded-sm border border-border" style={{ background: c }} />
                  {c}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {palette.map((row) => (
            <tr key={row}>
              <th scope="row" className="sticky left-0 bg-card p-2 text-left font-normal">
                <span className="flex items-center gap-2">
                  <button
                    onClick={() => onRemove(row)}
                    disabled={palette.length <= 2}
                    aria-label={`Remove ${row}`}
                    className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                  >
                    <X className="size-3.5" />
                  </button>
                  <span className="size-3 rounded-sm border border-border" style={{ background: row }} />
                  {row}
                </span>
              </th>
              {palette.map((col) => {
                if (row === col) return <td key={col} className="border-t border-border bg-muted/30 p-2 text-center text-muted-foreground">—</td>;
                const r = contrast(row, col);
                const g = grade(r);
                return (
                  <td key={col} className="border-t border-border p-1.5">
                    <div
                      className={cn("grid place-items-center rounded-md px-2 py-2.5", g === "Fail" && "opacity-45")}
                      style={{ background: simulate(row, vision), color: simulate(col, vision) }}
                      title={`${col} on ${row}: ${r.toFixed(2)}:1`}
                    >
                      <span className="text-sm font-semibold">{r.toFixed(1)}</span>
                      <span className="text-[0.65rem] opacity-90">{g === "AA18" ? "AA large" : g}</span>
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function App() {
  const initial = useMemo(readHash, []);
  const [fg, setFg] = useState(initial.fg);
  const [bg, setBg] = useState(initial.bg);
  const [palette, setPalette] = useState(initial.palette);
  const [vision, setVision] = useState<Vision>("normal");
  const [newColor, setNewColor] = useState("#a855f7");
  const [copied, setCopied] = useState(false);

  const ratio = contrast(fg, bg);
  const fixAA = nearestPassing(fg, bg, 4.5);
  const fixAAA = nearestPassing(fg, bg, 7);

  useEffect(() => {
    const p = new URLSearchParams({ fg, bg, p: palette.join(",") });
    history.replaceState(null, "", `#${p.toString().replace(/%23/g, "").replace(/%2C/g, ",")}`);
  }, [fg, bg, palette]);

  const share = async () => {
    await navigator.clipboard.writeText(location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <ClickSpark sparkColor={["#22c55e", "#f1f5f9"]} sparkCount={8} sparkRadius={22}>
      <div className="relative min-h-dvh overflow-x-clip">
        <DotPattern className="pointer-events-none absolute inset-x-0 top-0 h-[38rem] text-border/70 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />

        <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <a href="#" className="flex items-center gap-2.5 font-mono text-sm font-semibold tracking-tight">
            <span aria-hidden className="relative size-6 overflow-hidden rounded-full border border-border">
              <span className="absolute inset-y-0 left-0 w-1/2 bg-foreground" />
              <span className="absolute inset-y-0 right-0 w-1/2 bg-primary" />
            </span>
            contrast.lab
          </a>
          <button
            onClick={share}
            className="flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-sm hover:bg-muted"
          >
            {copied ? <Check className="size-4 text-primary" /> : <Copy className="size-4" />}
            {copied ? "Link copied" : "Copy share link"}
          </button>
        </header>

        <main className="relative mx-auto max-w-6xl px-5 pb-24 sm:px-8">
          <section className="pt-14 pb-12 sm:pt-24 sm:pb-16">
            <BlurFade>
              <div className="mb-6 inline-flex rounded-full border border-border bg-card/80 px-4 py-1.5">
                <AnimatedShinyText className="font-mono text-xs tracking-widest uppercase">WCAG 2.2 · AA · AAA · colour-blind preview</AnimatedShinyText>
              </div>
            </BlurFade>
            <TextAnimate as="h1" by="word" animation="blurInUp" once className="max-w-4xl text-[clamp(2.6rem,7vw,5.6rem)] leading-[0.95] font-semibold tracking-[-0.04em]">
              Can people actually read your colours?
            </TextAnimate>
            <BlurFade delay={0.3}>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
                Pick a text colour and a background. Contrast Lab scores it against WCAG, suggests the nearest colour that passes, and checks a whole palette at once.
              </p>
            </BlurFade>
          </section>

          {/* Checker */}
          <section aria-labelledby="checker" className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <h2 id="checker" className="sr-only">Pair checker</h2>
            <BlurFade delay={0.15} className="grid gap-5">
              <div className="grid gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
                <ColorField label="Text" value={fg} onChange={setFg} />
                <div className="flex justify-center">
                  <motion.button
                    whileTap={{ rotate: 180, scale: 0.9 }}
                    onClick={() => { setFg(bg); setBg(fg); }}
                    aria-label="Swap text and background"
                    className="grid size-11 place-items-center rounded-full border border-border hover:bg-muted"
                  >
                    <ArrowLeftRight className="size-4 rotate-90" />
                  </motion.button>
                </div>
                <ColorField label="Background" value={bg} onChange={setBg} />
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6">
                <BorderBeam size={90} duration={7} colorFrom="#22c55e" colorTo="#3b82f6" />
                <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">Contrast ratio</p>
                <p className="mt-1 flex items-baseline gap-1 font-mono text-6xl font-semibold tracking-tight sm:text-7xl" aria-live="polite">
                  <NumberTicker value={Math.floor(ratio * 100) / 100} decimalPlaces={2} className="text-foreground dark:text-foreground" />
                  <span className="text-3xl text-muted-foreground">:1</span>
                </p>
                <ul className="mt-5 grid gap-2">
                  {checks.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-3 border-t border-border pt-2">
                      <span>
                        <span className="font-mono text-sm font-semibold">{c.label}</span>
                        <span className="ml-2 text-sm text-muted-foreground">{c.detail} · {c.min}:1</span>
                      </span>
                      <Badge pass={ratio >= c.min} />
                    </li>
                  ))}
                </ul>
              </div>
            </BlurFade>

            <BlurFade delay={0.25} className="grid gap-5">
              <MagicCard className="rounded-2xl p-2" gradientFrom="#22c55e" gradientTo="#3b82f6" gradientColor="#1c2433">
                <Preview fg={fg} bg={bg} vision={vision} />
              </MagicCard>

              <div role="radiogroup" aria-label="Colour vision" className="flex flex-wrap gap-2">
                {visions.map((v) => (
                  <button
                    key={v.id}
                    role="radio"
                    aria-checked={vision === v.id}
                    onClick={() => setVision(v.id)}
                    className={cn(
                      "relative min-h-10 rounded-full border px-4 text-sm transition-colors",
                      vision === v.id ? "border-primary text-primary-foreground" : "border-border hover:bg-muted",
                    )}
                  >
                    {vision === v.id && (
                      <motion.span layoutId="vision-pill" className="absolute inset-0 -z-0 rounded-full bg-primary" transition={{ type: "spring", stiffness: 420, damping: 32 }} />
                    )}
                    <span className="relative">{v.label}</span>
                  </button>
                ))}
              </div>

              <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
                <p className="flex items-center gap-2 font-mono text-xs tracking-widest text-muted-foreground uppercase">
                  <Wand2 className="size-4" aria-hidden /> Nearest passing text colour
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {([["AA · 4.5:1", fixAA], ["AAA · 7:1", fixAAA]] as const).map(([label, fix]) => (
                    <AnimatePresence mode="popLayout" key={label}>
                      <motion.button
                        key={fix ?? "none"}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        disabled={!fix || fix === fg}
                        onClick={() => fix && setFg(fix)}
                        className="flex min-h-14 items-center gap-3 rounded-xl border border-border p-3 text-left enabled:hover:border-primary disabled:cursor-default"
                      >
                        <span className="size-9 shrink-0 rounded-lg border border-border" style={{ background: fix ?? "transparent" }} />
                        <span className="grid">
                          <span className="font-mono text-sm uppercase">{fix ?? "Not possible"}</span>
                          <span className="text-xs text-muted-foreground">
                            {label} {fix === fg ? "· already passes" : fix ? "· click to use" : "· change the background"}
                          </span>
                        </span>
                      </motion.button>
                    </AnimatePresence>
                  ))}
                </div>
              </div>
            </BlurFade>
          </section>

          {/* Palette */}
          <section aria-labelledby="palette" className="pt-24 sm:pt-32">
            <BlurFade inView>
              <p className="font-mono text-xs tracking-widest text-primary uppercase">02 · Palette</p>
              <h2 id="palette" className="mt-3 text-[clamp(2rem,4.5vw,3.4rem)] leading-none font-semibold tracking-[-0.03em]">
                Every pair, at once.
              </h2>
              <p className="mt-4 max-w-xl text-muted-foreground">
                Each cell is a column colour used as text on a row colour. Faded cells fail even the large-text minimum.
              </p>
            </BlurFade>

            <BlurFade inView delay={0.1} className="mt-8 grid gap-4">
              <form
                className="flex flex-wrap items-center gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!palette.includes(newColor) && palette.length < 10) setPalette([...palette, newColor]);
                }}
              >
                <input type="color" aria-label="New palette colour" value={newColor} onChange={(e) => setNewColor(e.target.value)} className="size-11" />
                <span className="font-mono text-sm uppercase">{newColor}</span>
                <button
                  type="submit"
                  disabled={palette.includes(newColor) || palette.length >= 10}
                  className="flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-40"
                >
                  <Plus className="size-4" /> Add colour
                </button>
                <span className="text-sm text-muted-foreground">{palette.length}/10 colours</span>
              </form>
              <Matrix palette={palette} vision={vision} onRemove={(c) => setPalette(palette.filter((x) => x !== c))} />
            </BlurFade>
          </section>
        </main>

        <footer className="border-t border-border">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-muted-foreground sm:px-8">
            <span>Ratios use the WCAG 2.x relative-luminance formula. Simulations: Machado et al. (2009).</span>
            <a href="https://aloysiuschen.com" className="underline decoration-border underline-offset-4 hover:text-foreground">
              Built by Aloysius Chen
            </a>
          </div>
        </footer>
      </div>
    </ClickSpark>
  );
}
