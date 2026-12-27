import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { Card } from "../../primitives";
import monthWall from "../month-wall";
import { defineModule, NO_FOCUS, type ViewProps } from "../types";
import type { Frame } from "./frame";
import type { mount } from "./scene";
import { messages } from "./messages";


export type WeatherPlan = {
  currency: string;
  // Closing targets by ISO year-month, in base currency major units.
  targets: Readonly<Record<string, number>>;
  tolerance: number;
  alert: number;
  // Host clock. The selector never consults a clock.
  today: string;
};

// 1 is the neutral sky: no verdict, because the period is partial or the data doubtful.
const labels = ["storm", "partial", "mist", "clear", "sun"] as const;
const cents = (value: number) => Math.round(value * 100);
// Below zero is a storm whatever else is unknown: only reassuring verdicts need complete data.
export function weatherKind(low: number, out: number, certain = true) {
  const a = cents(low), b = cents(out);
  return a < 0 ? 0 : !certain ? 1 : b <= 0 ? (a === 0 ? 2 : 3) : a < b ? 2 : a < 2 * b ? 3 : 4;
}

type Month = Frame["months"][number] & {
  from: string; to: string; day: string; partial: boolean;
  initialLow: number; gap: number | null; verdict: "ok" | "watch" | "off";
};
type Model = { months: Month[]; currency: string; selected: string | null; stale: boolean; incomplete: boolean };

export function createFinancialWeather(plan?: WeatherPlan) {
  if (plan && (!Number.isFinite(plan.tolerance) || !Number.isFinite(plan.alert) || plan.tolerance < 0 ||
    plan.alert < plan.tolerance || !/^\d{4}-\d{2}-\d{2}$/.test(plan.today) || !Number.isFinite(Date.parse(plan.today)))) {
    throw new RangeError("Invalid weather thresholds or observation date");
  }
  return defineModule<Model>({
    id: "financial-weather", size: "full",
    question: {
      fr: "Quand mon solde risque-t-il de passer sous zéro ?",
      de: "Wann könnte mein Saldo unter null fallen?",
      it: "Quando rischio di scendere sotto zero?",
      rm: "Cura pudess mes saldo crudar sut nulla?",
      en: "When could my balance drop below zero?",
    },
    messages,
    reads: [...monthWall.reads, "accounts", "data_quality", "low_point", "end_of_horizon"],
    select(snapshot, ctx) {
      const current = monthWall.select(snapshot, ctx);
      if (!current?.months.length) return null;
      const original = Object.keys(ctx.focus?.moved ?? {}).length
        ? monthWall.select(snapshot, { ...ctx, focus: NO_FOCUS }) : current;
      const dq = snapshot.data_quality;
      const incomplete = !!(dq.accounts_without_balance.length || dq.fx_missing.length || dq.rules_without_amount.length ||
        dq.needs_review_count || !snapshot.accounts.length || snapshot.accounts.some(a => a.balance_base == null || !a.observed_at));
      const stamps = [snapshot.as_of, dq.last_transaction_date, ...snapshot.accounts.map(a => a.observed_at?.slice(0, 10))];
      const observed = plan?.today ?? snapshot.as_of;
      const stale = stamps.some(d => d && (Date.parse(observed) - Date.parse(d)) / 86400000 > 7);
      const months: Month[] = current.months.map(m => {
        const base = original?.months.find(o => o.key === m.key) ?? m;
        const close = new Date(Date.parse(m.to) + 86400000).getUTCDate() === 1;
        const target = plan?.targets[m.key];
        const gap = plan && plan.currency === current.currency && close && target != null && Number.isFinite(target)
          ? (cents(m.end) - cents(target)) / 100 : null;
        return {
          key: m.key, from: m.from, to: m.to, partial: m.partial, day: m.low.date,
          kind: weatherKind(m.low.balance, m.out, !m.partial && !stale && !incomplete), low: m.low.balance,
          out: m.out, end: m.end, curve: m.curve, original: base.curve, initialLow: base.low.balance,
          changed: m.curve.some((v, i) => v !== base.curve[i]), gap,
          verdict: stale || incomplete ? "watch" : plan && gap != null && gap < -plan.alert ? "off"
            : plan && gap != null && gap < -plan.tolerance ? "watch" : "ok",
        };
      });
      return { months, currency: current.currency, selected: current.selected, stale, incomplete };
    },
    View: WeatherView,
  });
}

type Engine = ReturnType<typeof mount>;

function Terrain({ engine, onReady, ...props }: Frame & { engine: RefObject<Engine | null>; onReady: (ready: boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    latest.current = props;
    engine.current?.update(props);
  }, [props.months, props.index, props.animate]);
  useEffect(() => {
    const root = ref.current;
    if (!root || typeof window === "undefined" || typeof window.requestAnimationFrame !== "function") return;
    let ended = false, pending = false, visible = false;
    function show(next: boolean) {
      visible = next;
      if (engine.current) { engine.current.setVisible(next); return; }
      if (!visible || pending || ended) return;
      pending = true;
      void import("./scene.js").then(({ mount }) => {
        if (ended || !root) return;
        engine.current = mount(root);
        engine.current.update(latest.current);
        engine.current.setVisible(visible);
        onReady(true);
      }).catch(() => { if (!ended) setFailed(true); });
    }
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(
      ([entry]) => show(!!entry?.isIntersecting));
    if (observer) observer.observe(root); else show(true);
    return () => { ended = true; observer?.disconnect(); engine.current?.dispose(); engine.current = null; onReady(false); };
  }, []);
  return <div ref={ref} className="bz-wx-land" aria-hidden="true" data-fallback={failed}>
    <img alt="" /><canvas /><canvas /><canvas />
  </div>;
}

function WeatherView({ model, fmt, t, onAction }: ViewProps<Model>) {
  const [local, setLocal] = useState<string | null>(null);
  const [motion, setMotion] = useState(false);
  const engine = useRef<Engine | null>(null);
  const [ready, setReady] = useState(false);
  const [sound, setSound] = useState(false);
  const onReady = useCallback((next: boolean) => { setReady(next); if (!next) setSound(false); }, []);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const pref = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMotion(!pref.matches);
    sync();
    pref.addEventListener?.("change", sync);
    return () => pref.removeEventListener?.("change", sync);
  }, []);
  useEffect(() => { setLocal(null); }, [model.selected]);
  const { months, currency } = model;
  const worst = months.reduce((a,b) => a.low <= b.low ? a : b);
  const m = months.find(x => x.key === (model.selected ?? local)) ?? worst;
  const money = (v: number) => `${fmt.num(v, 2)} ${currency}`;
  // Never « clearing » alone: the overdraft stays in the word.
  const word = (o: Month) => o.kind === 0 && o.end >= 0 ? t("passing") : t(labels[o.kind]!);
  const issue = model.stale ? "stale" : model.incomplete ? "incomplete" : null;
  const unsure = m.kind === 1;
  const choose = (key: string) => {
    const pick = model.selected === key || (!model.selected && key === local) ? null : key;
    setLocal(pick);
    onAction({ type: "focus", focus: { month: pick } });
  };
  return <Card className="bz-wx" question={t("question")}>
    <section className="bz-wx-hero">
      <Terrain engine={engine} onReady={onReady} months={months} index={months.indexOf(m)} animate={motion} />
      <div className="bz-wx-lead" aria-live="polite">
        <span>{t("title")}</span>
        <strong>{fmt.month(m.from)} <small>{m.key.slice(0, 4)}</small></strong>
        <b>{unsure && issue ? t(issue) : word(m)}</b>
        <p>{fmt.shortDate(m.from)} – {fmt.shortDate(m.to)}{m.partial && !(unsure && !issue) && ` · ${t("partial")}`}</p>
        <p>{t("low")} · {fmt.shortDate(m.day)}</p>
        <strong>{money(m.low)}</strong>
        {m.changed && <p>{t("before")} · {money(m.initialLow)}</p>}
      </div>
      {ready && <button type="button" className="bz-wx-motion bz-wx-sound" aria-label={t(sound ? "mute" : "listen")} aria-pressed={sound}
        onClick={async () => setSound(await engine.current?.toggleSound() ?? false)}>
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
          <path d="M4 9.5v5h3.5l4.5 4v-13l-4.500 4z" fill="currentColor" />
          <path d={sound ? "M15.500 9.200a4 4 0 0 1 0 5.600M18.300 6.500a8 8 0 0 1 0 11" : "M16 9.500l5 5m0-5l-5 5"} />
        </svg>
      </button>}
      <button type="button" className="bz-wx-motion" aria-label={t(motion ? "stop" : "play")} onClick={() => setMotion(!motion)}>
        <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
          <path d={motion ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4l13 8-13 8z"} />
        </svg>
      </button>
    </section>
    <div className="bz-wx-strip">{months.map(o =>
      <button key={o.key} type="button" onClick={() => choose(o.key)} aria-pressed={m.key === o.key}>
        <b>{fmt.month(o.from)} {o.key.slice(0,4)}</b><span>{o.kind === 1 ? money(o.low) : word(o)}</span>
      </button>)}</div>
    <div className="bz-wx-figures">
      {m.gap !== null && <span>{t(m.verdict)} · {t("delta")}<b>{fmt.signed(m.gap, 2)} {currency}</b></span>}
      <span>{t("end")}<b>{money(m.end)}</b></span>
      <span>{t("spent")}<b>{money(m.out)}</b></span>
    </div>
    {months.some(o => o.changed) && <span>{t("moved")}</span>}
    {!(unsure && issue) && <div className="bz-wx-advice">
      {issue && <div>{t(issue)}</div>}
      {m.low < 0 ? t("risk", { date: fmt.shortDate(m.day) }) : t("calm")}
    </div>}
    <details><summary>{t("reason")}</summary><p>{t("rules")}</p></details>
  </Card>;
}
export default createFinancialWeather();
