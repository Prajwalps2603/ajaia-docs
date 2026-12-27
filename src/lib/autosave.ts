export type SaveResult =
  | { ok: true; version: number }
  | { ok: false; reason: "conflict" | "denied" | "failed"; message: string };

export type SaveStatus =
  | { state: "saved" | "unsaved" | "saving" }
  /** Couldn't reach the server. Retries by itself. */
  | { state: "retrying"; message: string }
  /** Someone else saved first. Waits for the user to choose. */
  | { state: "conflict"; message: string }
  /** Access was removed or reduced. Saving stops. */
  | { state: "denied"; message: string };

interface Options {
  version: number;
  read: () => string;
  send: (content: string, baseVersion: number) => Promise<SaveResult>;
  onStatus: (status: SaveStatus) => void;
  delay?: number;
  retryDelay?: number;
}

/**
 * Decides when to save. It sends one request at a time, because each save
 * needs the version returned by the one before it, and it never reports
 * "saved" while there are edits the server hasn't got.
 */
export class Autosaver {
  private version: number;
  private dirty = false;
  private stopped = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private running: Promise<void> | null = null;

  constructor(private readonly options: Options) {
    this.version = options.version;
  }

  get currentVersion() {
    return this.version;
  }

  /** True when there is nothing unsaved and nothing on its way. */
  get idle() {
    return !this.dirty && !this.running && !this.stopped;
  }

  /** Call on every edit. */
  changed() {
    this.dirty = true;
    if (this.stopped) return;
    if (!this.running) this.options.onStatus({ state: "unsaved" });
    this.schedule(this.options.delay ?? 800);
  }

  /** Saves now, and resolves once everything is saved or saving has failed. */
  flush(): Promise<void> {
    clearTimeout(this.timer);
    if (this.running) return this.running;
    if (!this.dirty || this.stopped) return Promise.resolve();
    this.running = this.run().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  /** Continues from `version` after the editor has taken the server's copy. */
  reset(version: number) {
    clearTimeout(this.timer);
    this.version = version;
    this.dirty = false;
    this.stopped = false;
    this.options.onStatus({ state: "saved" });
  }

  /** Settles a conflict by saving the local copy on top of `version`. */
  overwrite(version: number) {
    this.version = version;
    this.stopped = false;
    this.dirty = true;
    return this.flush();
  }

  /** A save already on its way still finishes, but nothing new starts. */
  dispose() {
    clearTimeout(this.timer);
    this.stopped = true;
  }

  private schedule(delay: number) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), delay);
  }

  private async run() {
    while (this.dirty) {
      this.dirty = false;
      this.options.onStatus({ state: "saving" });
      const result = await this.options
        .send(this.options.read(), this.version)
        .catch((): SaveResult => ({ ok: false, reason: "failed", message: "You appear to be offline." }));

      if (result.ok) {
        this.version = result.version;
        continue; // anything typed during the request is saved next
      }

      this.dirty = true;
      clearTimeout(this.timer);
      if (result.reason === "failed") {
        this.options.onStatus({ state: "retrying", message: result.message });
        this.schedule(this.options.retryDelay ?? 4000);
      } else {
        this.stopped = true;
        this.options.onStatus({ state: result.reason, message: result.message });
      }
      return;
    }
    clearTimeout(this.timer);
    this.options.onStatus({ state: "saved" });
  }
}
