import type { Frame } from "./frame";
export function mount(surface: HTMLDivElement): {
  update(frame: Frame): void;
  setVisible(visible: boolean): void;
  dispose(): void;
  // Resolves to whether the sound is now on. Silent until called.
  toggleSound(): Promise<boolean>;
};
