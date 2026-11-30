// Payments per week on the Overview: one column per week, split into payments that went through
// (blue, at the base) and ones that didn't (red, on top). Blue and red were checked with the dataviz
// palette validator for both themes (colour-blind separation ΔE 25+). Hover or focus a week for its
// numbers; a hidden table gives screen readers all of them.
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export type WeekBar = { label: string; range: string; ok: number; failed: number };

const ease = [0.23, 1, 0.32, 1] as const;
const okCls = "bg-[#2563eb] dark:bg-[#3b82f6]";
const failCls = "bg-[#e5484d]";

/** Clean axis steps: 0, then 1/2/5 × 10ⁿ up to the top. */
function ticksFor(max: number) {
  const raw = Math.max(1, max) / 3;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? pow * 10;
  const top = Math.max(step, Math.ceil(max / step) * step);
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
}

export function PaymentsChart({ data, height = 200, label }: { data: WeekBar[]; height?: number; label: string }) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState<number | null>(null);
  const ticks = ticksFor(Math.max(0, ...data.map((d) => d.ok + d.failed)));
  const top = ticks.at(-1)!;
  const px = (n: number) => (n / top) * height;
  const last = data.length - 1;

  return (
    <figure className="min-w-0">
      <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-muted-foreground" aria-hidden>
        <span className="inline-flex items-center gap-2"><span className={cn("size-2.5 rounded-[3px]", okCls)} /> Went through</span>
        <span className="inline-flex items-center gap-2"><span className={cn("size-2.5 rounded-[3px]", failCls)} /> Didn't go through</span>
      </div>

      <div className="flex gap-3" onMouseLeave={() => setActive(null)}>
        {/* Y axis */}
        <div className="relative w-6 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground" style={{ height }} aria-hidden>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2 leading-none" style={{ bottom: px(t) - 0 }}>{t}</span>
          ))}
        </div>

        <div className="relative min-w-0 flex-1">
          {/* Hairline grid, solid, behind the columns */}
          <div className="pointer-events-none absolute inset-x-0 top-0" style={{ height }} aria-hidden>
            {ticks.map((t) => (
              <span key={t} className={cn("absolute inset-x-0 h-px", t === 0 ? "bg-border" : "bg-border/60")} style={{ bottom: px(t) }} />
            ))}
          </div>

          <ol className="relative flex items-end" style={{ height }} aria-label={label}>
            {data.map((d, i) => {
              const total = d.ok + d.failed;
              const on = active === i;
              return (
                <li key={`${d.label}-${i}`} className="relative flex h-full min-w-0 flex-1 justify-center">
                  {/* The whole slot is the hit area, taller and wider than the column. */}
                  <button
                    type="button"
                    aria-label={`Week of ${d.range}: ${d.ok} went through, ${d.failed} didn't`}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                    className="group absolute inset-0 flex flex-col items-center justify-end rounded-lg outline-none focus-visible:bg-muted/60"
                  >
                    {i === last && total > 0 && !on && (
                      <span className="mb-1 text-[11px] font-semibold tabular-nums text-foreground">{total}</span>
                    )}
                    <span className={cn("flex w-full max-w-6 flex-col transition-opacity duration-150", active !== null && !on && "opacity-50")}>
                      {d.failed > 0 && <span className={cn("block rounded-t-[4px]", failCls)} style={{ height: Math.max(3, px(d.failed)) }} />}
                      {d.failed > 0 && d.ok > 0 && <span className="block h-[2px] bg-card" />}
                      {d.ok > 0 && <span className={cn("block", okCls, d.failed === 0 && "rounded-t-[4px]")} style={{ height: Math.max(3, px(d.ok)) }} />}
                      {total === 0 && <span className="block h-px bg-transparent" />}
                    </span>
                  </button>

                  <AnimatePresence>
                    {on && (
                      <motion.div
                        role="presentation"
                        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.18, ease } }}
                        exit={{ opacity: 0, transition: { duration: 0.1, ease } }}
                        className={cn(
                          "pointer-events-none absolute z-10 w-max origin-bottom rounded-2xl bg-foreground px-3 py-2 text-[12px] text-background shadow-soft",
                          i < 2 ? "left-0" : i > data.length - 3 ? "right-0" : "left-1/2 -translate-x-1/2",
                        )}
                        style={{ bottom: px(total) + 10 }}
                      >
                        <p className="font-semibold">Week of {d.range}</p>
                        <p className="mt-0.5 flex items-center gap-1.5"><span className={cn("size-2 rounded-[2px]", okCls)} /> <span className="tabular-nums">{d.ok}</span> went through</p>
                        <p className="flex items-center gap-1.5"><span className={cn("size-2 rounded-[2px]", failCls)} /> <span className="tabular-nums">{d.failed}</span> didn't</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ol>

          <div className="mt-2 flex" aria-hidden>
            {data.map((d, i) => (
              <span key={i} className={cn("min-w-0 flex-1 truncate text-center text-[11px] text-muted-foreground", i % 2 === 1 && i !== last && "max-sm:invisible")}>{d.label}</span>
            ))}
          </div>
        </div>
      </div>

      <figcaption className="sr-only">
        {label}
        <table>
          <thead><tr><th scope="col">Week of</th><th scope="col">Went through</th><th scope="col">Didn't go through</th></tr></thead>
          <tbody>
            {data.map((d, i) => <tr key={i}><th scope="row">{d.range}</th><td>{d.ok}</td><td>{d.failed}</td></tr>)}
          </tbody>
        </table>
      </figcaption>
    </figure>
  );
}
