// Module 6, Step 2: what the live commentator is told. Each time it finishes
// a line, the app sums up what happened since (lib/cast/events.ts) and sends
// your text to the commentator, who answers it out loud.
//
// Plain rules, no AI. Uses only `update` and `state` (what has happened so
// far), so it cannot spoil the result. Only "final" and "postgame" say who won.
import { ENERGY_TAGS } from "@/lib/cast/events";
import type { LiveState, LiveUpdate } from "@/lib/cast/events";
import type { Side, Standing } from "@/lib/cast/types";

const MAX_WORDS = 60;

/** Different opening words for each line, so two lines never start alike. */
const OPENERS = [
  "Right now,",
  "Meanwhile,",
  "Check this out:",
  "And now,",
  "Here is the story:",
  "Listen to this:",
  "Watch this,",
  "Okay, so",
];

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

const pick = <T>(items: T[], n: number): T => items[n % items.length];

function record(s: Standing | null | undefined): string {
  if (!s) return "";
  return ` (${s.w}-${s.d}-${s.l}, rank ${s.rank}, ${s.points} points)`;
}

function resultText(state: LiveState): string {
  const r = state.result;
  const { red, blue } = state.score;
  const score = `${red} to ${blue}`;
  if (!r || r.winner === null) return `The game is over, ${score}.`;
  if (r.winner === "draw")
    return `The game is over. ${state.red} and ${state.blue} draw, ${score}.`;
  const winner = state[r.winner];
  const loser = state[r.winner === "red" ? "blue" : "red"];
  return `The game is over. ${winner} wins against ${loser}, ${score}.`;
}

/** One fact about how the game went, for the wrap-up. */
function wrapFact(state: LiveState): string {
  if (state.leadChanges > 0)
    return `The lead changed hands ${state.leadChanges} times.`;
  if (state.longestLead)
    return `${state[state.longestLead.side]} held the lead for ${state.longestLead.turns} turns.`;
  if (state.biggestSwing)
    return `The biggest swing was ${state.biggestSwing.amount} squares.`;
  return `${state.painted}% of the board got painted.`;
}

/** A story from the running stats, when nothing new happened. */
function story(update: LiveUpdate, state: LiveState): string {
  const options: string[] = [];
  if (state.stalled)
    options.push(
      `${state[state.stalled.side]} has not added a square in ${state.stalled.turns} turns.`,
    );
  if (state.momentum.red !== state.momentum.blue)
    options.push(
      `${state.momentum.red > state.momentum.blue ? state.red : state.blue} has the momentum, ${Math.max(
        state.momentum.red,
        state.momentum.blue,
      )} squares to ${Math.min(state.momentum.red, state.momentum.blue)} lately.`,
    );
  if (state.longestLead)
    options.push(
      `${state[state.longestLead.side]} has held the lead for ${state.longestLead.turns} turns, the longest so far.`,
    );
  if (state.biggestSwing)
    options.push(
      `The biggest swing so far was ${state.biggestSwing.amount} squares to ${state[state.biggestSwing.side]}.`,
    );
  options.push(
    `${state.painted}% of the board is painted, with ${Math.max(0, state.lastTurn - state.turn)} turns to go.`,
  );
  return pick(options, update.line);
}

/** What happened since the last update, best fact first (never empty). */
function facts(update: LiveUpdate, state: LiveState): string[] {
  const name = (side: Side) => state[side];
  const out: string[] = [];
  if (update.comeback)
    out.push(
      `${name(update.comeback.side)} was ${update.comeback.behind} squares behind and now leads!`,
    );
  else if (update.leadChanges.length > 0) {
    const last = update.leadChanges[update.leadChanges.length - 1];
    out.push(`${name(last.side)} takes the lead.`);
  }
  if (update.swing)
    out.push(
      `${name(update.swing.side)} moves the gap by ${update.swing.amount} squares in a few turns!`,
    );
  if (update.bombs > 0 || update.flipped > 0) {
    const parts: string[] = [];
    if (update.bombs > 0)
      parts.push(
        `${update.bombs} bomb${update.bombs === 1 ? "" : "s"} went off`,
      );
    if (update.flipped > 0)
      parts.push(
        `${update.flipped} square${update.flipped === 1 ? "" : "s"} changed color`,
      );
    out.push(`${parts.join(" and ")}.`);
  }
  const { red, blue } = update.gained;
  if (out.length === 0 && (red > 0 || blue > 0)) {
    const gapNow = state.score.red - state.score.blue;
    out.push(
      `Red gained ${Math.max(0, red)} squares and blue gained ${Math.max(0, blue)}. The gap went from ${update.gapThen} to ${gapNow}.`,
    );
  }
  if (out.length === 0) out.push(story(update, state));
  return out;
}

/**
 * One short update about `update`, in plain English, starting with its
 * energy tag. Uses only `update` and `state` (what has happened so far).
 */
export function describeUpdate(update: LiveUpdate, state: LiveState): string {
  const tag = ENERGY_TAGS[update.energy];
  const { red, blue } = state;
  let body: string;

  if (update.kind === "pregame") {
    body = `${red} takes red${record(state.stakes.red)}. ${blue} takes blue${record(state.stakes.blue)}. Who comes out on top today?`;
  } else if (update.kind === "start" && update.turn === update.fromTurn) {
    body = `We are underway! ${red} plays red against ${blue} on blue.${update.showScore ? ` The score is ${state.score.red} to ${state.score.blue}.` : ""}`;
  } else if (update.kind === "final") {
    body = resultText(state);
  } else if (update.kind === "postgame") {
    body = `Thanks for tuning in! ${resultText(state)} ${wrapFact(state)}`;
  } else {
    const opener = pick(OPENERS, update.line);
    const match = update.showScore
      ? `${red} has ${state.score.red}, ${blue} has ${state.score.blue}.`
      : pick(
          [
            `It is ${red} against ${blue}.`,
            `${blue} is hunting ${red} out there.`,
            `${red} and ${blue} keep trading blows.`,
            `Eyes on ${red} versus ${blue}.`,
          ],
          update.line,
        );
    const list = facts(update, state);
    const build = (n: number) =>
      `${opener} ${list.slice(0, n).join(" ")} ${match}`;
    // Too long: use fewer facts, then only the names.
    body = build(2);
    if (words(`${tag} ${body}`) > MAX_WORDS) body = build(1);
    if (words(`${tag} ${body}`) > MAX_WORDS)
      body = `${opener} ${list[0]} ${red} against ${blue}.`;
  }

  return `${tag} ${body}`;
}
