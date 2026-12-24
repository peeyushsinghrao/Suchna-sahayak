import { describe, expect, it } from "vitest";
import { attProgress, greeting, plpProgress, relativeTime, yogaProgress } from "./progress";
import { createPlpState } from "./plp";
import { createAttState } from "./attendance";
import { createYogaState } from "./yoga";

describe("progress helpers", () => {
  it("greets by time of day", () => {
    expect([5, 11, 12, 16, 17, 21, 22, 2].map(greeting)).toEqual(["सुप्रभात", "सुप्रभात", "नमस्ते", "नमस्ते", "शुभ संध्या", "शुभ संध्या", "नमस्कार", "नमस्कार"]);
  });
  it("formats relative time", () => {
    const now = Date.UTC(2026, 2, 10, 12);
    expect(relativeTime(now - 10_000, now)).toBe("अभी");
    expect(relativeTime(now - 3 * 60_000, now)).toBe("3 मिनट पहले");
    expect(relativeTime(now - 2 * 3_600_000, now)).toBe("2 घंटे पहले");
    expect(relativeTime(now - 26 * 3_600_000, now)).toBe("कल");
    expect(relativeTime(now - 4 * 86_400_000, now)).toBe("4 दिन पहले");
  });
  it("measures completion", () => {
    const p = createPlpState();
    expect(plpProgress(p)).toBe(0);
    p.ahwcName = "A"; p.jila = "J"; p.rows = p.rows.map(() => ({ lakshya: "1", prapti: "1" }));
    p.karmachari = [{ ...p.karmachari[0], naam: "N", pad: "AMO" }];
    expect(plpProgress(p)).toBe(100);
    const a = createAttState(); a.office = "X"; a.fromDate = "2026-03-01"; a.toDate = "2026-03-31";
    expect(attProgress(a)).toBe(67);
    const y = createYogaState(); y.centerName = "C";
    expect(yogaProgress(y)).toBe(33);
  });
});
