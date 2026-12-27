import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import before from "../fixtures/before.json";
import type { CashEvent, Snapshot } from "../src";
import { placeLabels } from "../src/modules/payday-pressure";
import { Question } from "../src/modules/Question";
import { findModule } from "../src/modules/registry";

afterEach(cleanup);

// An invented household with six bills on the same day, in cents.
const extra: CashEvent[] = [["Impôts, tranche 1", "2400.10"], ["Impôts, tranche 2", "2700.40"], ["Crédit privé", "1300.35"], ["Carte", "800.85"]]
  .map(([label, amount], i) => ({ date: "2026-10-01", label: label!, amount: amount!, direction: "outflow", original_amount: amount!, currency: "CHF", kind: "obligation", ref_id: `x${i}`, status: "open", category: null }));
const base = before as Snapshot;
const before0 = base.cycles.find((c) => c.key === "before_income")!;
const due = (Number(base.due_before_next_income) + extra.reduce((s, e) => s + Number(e.amount), 0)).toFixed(2);
const crowded: Snapshot = {
  ...base,
  events: [...extra, ...base.events],
  cycles: base.cycles.map((c) => (c === before0 ? { ...c, items: [...extra, ...c.items] } : c)),
  due_before_next_income: due,
  gap_before_next_income: (Number(base.opening_balance) - Number(due)).toFixed(2),
};
const ctx = { locale: "fr" as const, horizon: "cycles" as const };

describe("payday orbit on a crowded day", () => {
  it("six bills on one day become one planet, with their total", () => {
    const m = findModule("payday-pressure")!.select(crowded, ctx) as any;
    const day = m.planets.filter((p: any) => p.date === "2026-10-01");
    expect(day).toHaveLength(1);
    expect(day[0].count).toBe(6);
    expect(day[0].amount).toBeCloseTo(1800 + 900 + 2400.1 + 2700.4 + 1300.35 + 800.85, 2);
    for (const date of new Set(m.planets.map((p: any) => p.date))) expect(m.planets.filter((p: any) => p.date === date).length).toBeLessThanOrEqual(2);
  });

  it("without a move it never says « était … avant ton « et si » », even with cents", () => {
    const { container } = render(<div className="bz"><Question module={findModule("payday-pressure")!} snapshot={crowded} locale="fr" /></div>);
    expect(container.textContent).not.toContain("avant ton « et si »");
    expect(container.textContent).toContain("6 factures");
  });

  it("every planet stays inside the drawing", () => {
    const { container } = render(<div className="bz"><Question module={findModule("payday-pressure")!} snapshot={crowded} locale="fr" /></div>);
    for (const g of container.querySelectorAll("g.bz-n-hit")) {
      const c = g.querySelector("circle")!;
      const [x, y, r] = ["cx", "cy", "r"].map((a) => Number(c.getAttribute(a))) as [number, number, number];
      expect(x - r).toBeGreaterThanOrEqual(-90);
      expect(x + r).toBeLessThanOrEqual(730);
      expect(y - r).toBeGreaterThanOrEqual(-40);
      expect(y + r).toBeLessThanOrEqual(680);
    }
  });

  // Days of a month where the bills crowd the first week, in degrees along the arc, two on the fourth day.
  const dots = [11, 33, 44, 44, 55, 88, 100, 133, 155, 177, 211, 244, 266].map((d, i, all) => {
    const [a, r] = [((120 + d) * Math.PI) / 180, 214 + (all[i - 1] === d ? 62 : 0)];
    return { cx: 320 + Math.cos(a) * r, cy: 320 + Math.sin(a) * r, r: i === 2 ? 33 : 14, w: 140 };
  });

  it.each([42, 24])("no label touches another label or a planet, and all of them are placed (rows of %s)", (row) => {
    const boxes = placeLabels(dots, row).map((l) => ({ l: l!.anchor === "end" ? l!.x - 140 : l!.x, y: l!.y }));
    boxes.forEach((b, i) => {
      expect(b.y - row / 2).toBeGreaterThanOrEqual(-40);
      expect(b.y + row / 2).toBeLessThanOrEqual(680);
      for (const o of boxes.slice(i + 1)) expect(Math.abs(b.y - o.y) >= row - 0.01 || Math.abs(b.l - o.l) >= 140).toBe(true);
      for (const d of dots) {
        const dx = Math.max(b.l - d.cx, d.cx - b.l - 140, 0);
        const dy = Math.max(Math.abs(b.y - d.cy) - row / 2, 0);
        expect(Math.hypot(dx, dy)).toBeGreaterThan(d.r);
      }
    });
  });

  it("the frame widens so that the longest label is never cut", () => {
    const { container } = render(<div className="bz"><Question module={findModule("payday-pressure")!} snapshot={crowded} locale="fr" /></div>);
    const [x, , width] = container.querySelector("svg[role=img]")!.getAttribute("viewBox")!.split(" ").map(Number) as [number, number, number];
    for (const text of container.querySelectorAll("g.bz-n-hit > text")) {
      const [at, room] = [Number(text.getAttribute("x")), text.textContent!.length * 7.5];
      if (text.getAttribute("text-anchor") === "end") expect(at - room).toBeGreaterThanOrEqual(x);
      else expect(at + room).toBeLessThanOrEqual(x + width);
    }
  });

  it("a side with more bills than rows keeps the heaviest labels", () => {
    const many = Array.from({ length: 40 }, (_, i) => ({ cx: 100, cy: i * 16, r: 10 + i / 2, w: 100 }));
    const placed = placeLabels(many, 42);
    expect(placed.filter(Boolean)).toHaveLength(17);
    expect(placed.at(-1)).not.toBeNull();
    expect(placed[0]).toBeNull();
  });
});
