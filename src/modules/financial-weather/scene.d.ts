import type { Frame } from "./frame";
export function mount(surface: HTMLDivElement): {
  update(frame: Frame): void;
  setVisible(visible: boolean): void;
  dispose(): void;
};
