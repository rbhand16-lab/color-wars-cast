// @vitest-environment node
import { describe, expect, it } from "vitest";
import { describeUpdate } from "@/lib/cast/describe";
import {
  ENERGY_TAGS,
  pregameUpdate,
  postgameUpdate,
  stateAt,
  summarizeSince,
} from "@/lib/cast/events";
import { sampleGameData } from "@/lib/cast/game";
import { fakeGame } from "./helpers/game";

const WINNER_WORDS = /\b(wins?|won|beats?|final)\b/i;
const words = (s: string) => s.trim().split(/\s+/).length;

/** Every update a game would send, in order, as [update, state] pairs. */
function broadcast(game = sampleGameData(), step = 80) {
  const last = game.turns.length - 1;
  const out = [{ update: pregameUpdate(game), state: stateAt(game, 0) }];
  let from = 0;
  let line = 2;
  for (let to = 0; to < last; to += step) {
    out.push({
      update: summarizeSince(game, from, to, line),
      state: stateAt(game, to),
    });
    from = to;
    line++;
  }
  out.push({
    update: summarizeSince(game, from, last, line),
    state: stateAt(game, last),
  });
  out.push({
    update: postgameUpdate(game, line + 1),
    state: stateAt(game, last),
  });
  return out;
}

describe("describeUpdate", () => {
  it("starts with the energy tag, names both players, and stays short", () => {
    for (const { update, state } of broadcast()) {
      const text = describeUpdate(update, state);
      expect(text.startsWith(`${ENERGY_TAGS[update.energy]} `)).toBe(true);
      expect(text).toContain(state.red);
      expect(text).toContain(state.blue);
      expect(words(text)).toBeLessThanOrEqual(60);
      expect(text).not.toMatch(/[{}]/);
      expect(text.match(/\[/g)).toHaveLength(1);
    }
  });

  it("never says who wins before the final", () => {
    for (const { update, state } of broadcast()) {
      if (update.kind === "final" || update.kind === "postgame") continue;
      expect(describeUpdate(update, state)).not.toMatch(WINNER_WORDS);
    }
  });

  it("says the result at the final and in the wrap-up", () => {
    const all = broadcast();
    const final = all.find((x) => x.update.kind === "final")!;
    const post = all.find((x) => x.update.kind === "postgame")!;
    expect(describeUpdate(final.update, final.state)).toMatch(/over/i);
    expect(describeUpdate(post.update, post.state)).toMatch(/over/i);
  });

  it("gives the score only when showScore is true", () => {
    for (const { update, state } of broadcast()) {
      if (update.kind !== "play") continue;
      const text = describeUpdate(update, state);
      const score = `${state.score.red}, `;
      if (update.showScore) expect(text).toContain(score);
      else expect(text).not.toContain(`has ${state.score.red}`);
    }
  });

  it("never starts two lines in a row the same way", () => {
    const game = sampleGameData();
    const texts = broadcast(game, 40).map(({ update, state }) =>
      describeUpdate(update, state).replace(/^\[[^\]]*\]\s*/, ""),
    );
    for (let i = 1; i < texts.length; i++) {
      const a = texts[i - 1].split(" ").slice(0, 2).join(" ");
      const b = texts[i].split(" ").slice(0, 2).join(" ");
      expect(b).not.toBe(a);
    }
  });

  it("gives the records before the game and the swing number in a swing", () => {
    const game = sampleGameData();
    game.stakes = {
      red: { rank: 3, points: 21, w: 7, d: 0, l: 2 },
      blue: { rank: 6, points: 15, w: 5, d: 0, l: 4 },
    };
    const pre = describeUpdate(pregameUpdate(game), {
      ...stateAt(game, 0),
      stakes: game.stakes,
    });
    expect(pre).toContain("7-0-2");
    expect(pre).toContain("5-0-4");

    const scores: [number, number][] = [];
    for (let i = 0; i < 40; i++) scores.push([20, 20]);
    for (let i = 0; i < 20; i++) scores.push([20 + i * 3, 20]);
    for (let i = 0; i < 20; i++) scores.push([80, 20]);
    const g = fakeGame(scores);
    const update = summarizeSince(g, 40, 59, 3);
    expect(update.swing).not.toBeNull();
    const text = describeUpdate(update, stateAt(g, 59));
    expect(text).toContain(String(update.swing!.amount));
  });

  it("returns something for a quiet update", () => {
    const game = sampleGameData();
    const update = summarizeSince(game, 600, 600, 5);
    expect(describeUpdate(update, stateAt(game, 600)).length).toBeGreaterThan(
      20,
    );
  });
});
