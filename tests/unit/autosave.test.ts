import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Autosaver, type SaveResult } from "@/lib/autosave";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

function setup(send: (content: string, version: number) => Promise<SaveResult>) {
  const page = { text: "" };
  const states: string[] = [];
  const sender = vi.fn(send);
  const saver = new Autosaver({
    version: 1,
    read: () => page.text,
    send: sender,
    onStatus: (status) => states.push(status.state),
  });
  const type = (text: string) => {
    page.text = text;
    saver.changed();
  };
  return { saver, sender, states, type };
}

const accept = async (_content: string, version: number): Promise<SaveResult> => ({ ok: true, version: version + 1 });

describe("Autosaver", () => {
  it("waits for a pause in typing, then saves once", async () => {
    const { sender, states, type } = setup(accept);
    type("a");
    await vi.advanceTimersByTimeAsync(500);
    type("ab");
    await vi.advanceTimersByTimeAsync(500);
    expect(sender).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(300);
    expect(sender.mock.calls).toEqual([["ab", 1]]);
    expect(states.at(-1)).toBe("saved");
  });

  it("saves text typed during a request afterwards, using the new version", async () => {
    let finishFirst!: (result: SaveResult) => void;
    let calls = 0;
    const { saver, sender, states, type } = setup((content, version) =>
      calls++ === 0 ? new Promise((resolve) => (finishFirst = resolve)) : accept(content, version),
    );
    type("first");
    const done = saver.flush();
    type("first and second");
    finishFirst({ ok: true, version: 2 });
    await done;

    expect(sender.mock.calls).toEqual([["first", 1], ["first and second", 2]]);
    expect(states.filter((state) => state === "saved")).toHaveLength(1);
    expect(saver.idle).toBe(true);
  });

  it("retries by itself after a network failure", async () => {
    let online = false;
    const { saver, states, type } = setup((content, version) =>
      online ? accept(content, version) : Promise.reject(new Error("offline")),
    );
    type("text");
    await saver.flush();
    expect(states.at(-1)).toBe("retrying");
    expect(saver.idle).toBe(false);

    online = true;
    await vi.advanceTimersByTimeAsync(4000);
    expect(states.at(-1)).toBe("saved");
  });

  it("doesn't keep retrying after the page is closed", async () => {
    const { saver, sender, type } = setup(() => Promise.reject(new Error("offline")));
    type("text");
    const lastSave = saver.flush();
    saver.dispose();
    await lastSave;
    await vi.advanceTimersByTimeAsync(20_000);
    expect(sender).toHaveBeenCalledTimes(1);
  });

  it("stops on a conflict until the user chooses, then saves on top", async () => {
    let conflict = true;
    const { saver, sender, states, type } = setup((content, version) =>
      conflict ? Promise.resolve({ ok: false, reason: "conflict", message: "" }) : accept(content, version),
    );
    type("mine");
    await saver.flush();
    type("mine, still typing");
    await vi.advanceTimersByTimeAsync(20_000);
    expect(sender).toHaveBeenCalledTimes(1);
    expect(states.at(-1)).toBe("conflict");

    conflict = false;
    await saver.overwrite(5);
    expect(sender).toHaveBeenLastCalledWith("mine, still typing", 5);
    expect(saver.currentVersion).toBe(6);
  });
});
