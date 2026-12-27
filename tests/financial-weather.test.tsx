import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { createFinancialWeather, Dashboard, financialWeather, findModule, NO_FOCUS, weatherKind } from "../src";
import type { Snapshot } from "../src";
import fixture from "../fixtures/after.json";

const snapshot = fixture as unknown as Snapshot;
const ctx = { locale: "fr", horizon: "cycles" } as const;

describe("financial-weather", () => {
  it("registers the module and separates the trough from the final balance", () => {
    expect(findModule("financial-weather")).toBe(financialWeather);
    expect(weatherKind(-1, -5, 100)).toBe(0);
    expect(weatherKind(0, -5, 100)).toBe(1);
    expect(weatherKind(120, 99.99, 100)).toBe(2);
    expect(weatherKind(120, 100, 100)).toBe(3);
    expect(weatherKind(200, 200, 100)).toBe(4);
    expect(weatherKind(1, 1, 0)).toBe(3);
  });

  it("only compares a covered closing date in the correct currency", () => {
    const source = financialWeather.select(snapshot, ctx)!;
    const plan = {
      today: snapshot.as_of, currency: snapshot.base_currency, tolerance: 300, alert: 600,
      targets: Object.fromEntries(source.months.map(m => [m.key, m.end + 980])),
    };
    const view = createFinancialWeather(plan).select(snapshot, ctx)!;
    expect(view.months[0]?.gap).toBe(-980);
    expect(view.months[0]?.verdict).toBe("off");
    expect(view.months.at(-1)?.gap).toBeNull();
    expect(createFinancialWeather({ ...plan, currency: "XXX" }).select(snapshot, ctx)?.months[0]?.gap).toBeNull();
    expect(createFinancialWeather({ ...plan, today: snapshot.horizon_end }).select(snapshot, ctx)?.stale).toBe(true);
    expect(() => createFinancialWeather({ ...plan, alert: -1 })).toThrow(RangeError);
  });

  it("replays a move without writing into the source", () => {
    const before = JSON.stringify(snapshot);
    const event = snapshot.events.find(e => e.direction === "outflow" && e.ref_id)!;
    const focus = { ...NO_FOCUS, moved: { [event.ref_id!]: snapshot.horizon_end } };
    const result = financialWeather.select(snapshot, { ...ctx, focus })!;
    expect(result.months.some(m => m.changed)).toBe(true);
    expect(result).toEqual(financialWeather.select(snapshot, { ...ctx, focus }));
    expect(JSON.stringify(snapshot)).toBe(before);
  });

  it("renders readable amounts on the server without booting the animation", () => {
    for (const locale of ["fr", "de", "it", "rm", "en"] as const) {
      for (const theme of ["light", "dark"] as const) {
        const html = renderToStaticMarkup(<Dashboard modules={[financialWeather]} snapshot={snapshot} locale={locale} theme={theme} />);
        expect(html).toContain("bz-wx-lead");
        expect(html).not.toMatch(/NaN|undefined|⟦|Infinity|data:image/);
      }
    }
  });
});
