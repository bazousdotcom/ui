export interface Frame {
  months: ReadonlyArray<{
    key: string;
    kind: number;
    end: number;
    out: number;
    low: number;
    curve: number[];
    original: number[];
    changed: boolean;
  }>;
  index: number;
  animate: boolean;
}
