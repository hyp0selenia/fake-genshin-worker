import type { GUI } from "lil-gui";

export default class Debug {
  active: boolean;
  ui: GUI | null;
  constructor(Gui?: typeof GUI) {
    this.active = Gui !== undefined;
    this.ui = Gui ? new Gui() : null;
  }
}
