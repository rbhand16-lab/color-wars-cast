# Color Wars Cast: economics

## 1. What one viewer costs

Where the numbers come from: Langfuse project `My Project`, one session (broadcast) per run on 2026-12-02. The Fenrir run started at 12:16:41 and the Charon run at 12:20:39.
Game: `r01-s01` (red `Bot 4` vs blue `Bot 1`). Voice: `Fenrir` (the one I kept). Persona: `Jonas`.

| Number                                   | Value   | Where I found it                                     |
| ---------------------------------------- | ------- | ---------------------------------------------------- |
| Lines in the broadcast                   | 19      | Langfuse: `commentary-line` generations in the trace |
| Cost per line (average)                  | $0.0092 | Total cost of the 19 lines / 19                      |
| Cost per game (one 2.5-minute broadcast) | $0.1752 | Sum of the 19 line costs in Langfuse                 |
| Latency (update to first audio, average) | 959 ms  | Langfuse: `latencyMs` on each line, averaged         |
| Audio seconds per game                   | 138.6 s | Langfuse metadata `audioSeconds`, summed             |
| Cost per viewer-hour                     | $4.21   | $0.1752 x (60 / 2.5)                                 |

The game takes about 2.5 minutes from the first line to the end of the wrap-up (timestamps of the first and last line, about 146 seconds plus the last line's audio). I rounded to 2.5 minutes.

Which part costs the most: the cost of a line climbs as the game goes on. Line 2 cost $0.0050 and line 19 cost $0.0139, almost three times more. The commentator hears its own past lines again on every new line, so each line costs more than the one before.
I did not split one line into text in, audio in, text out and audio out.

## 2. Two voices or two personas

I compared: Fenrir and Charon, with the same persona (Jonas), on the same game (`r01-s01`, Bot 4 vs Bot 1).

|                               | Option A: Fenrir                                           | Option B: Charon                |
| ----------------------------- | ---------------------------------------------------------- | ------------------------------- |
| Cost per game                 | $0.1752                                                    | $0.1755                         |
| Cost per line                 | $0.0092 (19 lines)                                         | $0.0098 (18 lines)              |
| Audio seconds per game        | 138.6                                                      | 138.9                           |
| Latency (average)             | 959 ms                                                     | 927 ms                          |
| Which sounded better, and why | Better: more energy and it lifted its voice on big moments | Worse: sounded robotic and flat |

Which is cheaper? The two cost almost the same per game ($0.1752 against $0.1755). The small difference in cost per line comes from the number of lines, 19 against 18, not from the voice. Fenrir sounded better, so it is worth keeping: it costs nothing extra.

## 3. My price

Model: subscription.

|                                       | Value            |
| ------------------------------------- | ---------------- |
| Price                                 | $14.99 per month |
| Cost to serve that unit               | $8.42            |
| Gross margin = (price - cost) / price | 43.8%            |

How I worked out the cost of one unit: I assume a subscriber watches 2 hours a month, about 48 games of 2.5 minutes. That is the size of the class's 45-game slate. So 2 hours x $4.21 per viewer-hour = $8.42. (The 2 hours is my assumption. The $4.21 comes from my Langfuse run.)

Why a customer would pay this price: every game gets a live, spoiler-free commentator with a real voice, for one flat monthly price. A fan never counts games or pays per match.

Pricing page, what a viewer sees:
"Every Color Wars game, called live by Jonas. $14.99 a month, cancel anytime."
"Jonas never spoils the result, and you can switch to captions whenever you want."

## 4. One residual risk

A heavy viewer can cost more than they pay. The cost per viewer-hour is $4.21, so a subscriber who watches 4 hours a month costs $16.84, more than the $14.99 price, and I lose money on them. My numbers also come from one game, and cost per line grows as the game goes on, so longer games cost more.
What I would do: add a fair-use cap of 3 hours of live voice a month (cost $12.63, margin 15.7%). After the cap, the viewer gets text updates only, with no live voice session. I would also re-measure the cost on a few more games before launch.
