// Which computer a session runs on. The board polls
// `hc machine ls` and shares the result; the board and the pane headers draw from it.

import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { hc, readTextFile, shared, setShared } from "herdr";
import { hash } from "./kit.js";
import { P, txt, well } from "./ui.js";

const KEY = "wocc.machines"; // { host, list: [{ name, state, why }] }
// Kept apart from the quest-state colours (green, red, gold).
const TINTS = ["#7cc4f0", "#d79af0", "#f0a868", "#5fd6c4", "#f5a0bd", "#a4acf8", "#c8d48a", "#c9b6a0"];

const known = () => shared(KEY) ?? { host: null, list: [] };
export const hostName = () => known().host || "this computer";
export const remotes = () => known().list ?? [];
export const labelOf = (machine) => machine ?? hostName();

/** One colour per machine. Names are placed in sorted order, so no two share one until they run out. */
export function tint(machine) {
  const names = [...new Set([hostName(), ...remotes().map((m) => m.name), labelOf(machine)])].sort();
  const used = new Set();
  for (const n of names) {
    let i = hash(n) % TINTS.length;
    if (used.size < TINTS.length) while (used.has(i)) i = (i + 1) % TINTS.length;
    used.add(i);
    if (n === labelOf(machine)) return TINTS[i];
  }
  return TINTS[0];
}

async function refresh() {
  const old = known();
  let { host, list } = old;
  try { host = ((await readTextFile("/etc/hostname")) ?? "").trim().split(".")[0] || host; } catch {}
  try {
    const r = await hc(["machine", "ls", "--json"]);
    if (r.code === 0) {
      list = (JSON.parse(r.stdout).machines ?? []).filter((m) => !m.temporary)
        .map((m) => ({ name: m.name, state: m.state, why: m.why ?? null }))
        .sort((a, b) => (a.name < b.name ? -1 : 1));
    }
  } catch {}
  const next = { host, list };
  if (JSON.stringify(next) !== JSON.stringify(old)) setShared(KEY, next);
}

/** Keeps the list fresh. Call once, from the board's init. */
export function watchMachines(cx) {
  cx.spawn(refresh);
  cx.timer.every(15000, (cx) => { cx.spawn(refresh); });
}

/** A small plate with the machine's name in its colour. */
export function badge(machine) {
  const c = tint(machine);
  return well(h_flex().flex_none().h(20).pl(6).pr(7).gap(5).items_center().rounded(2), { bg: P.night, lit: c })
    .child(div().size(7).flex_none().rounded(1).bg(c))
    .child(txt(labelOf(machine), 14, c, 800));
}
