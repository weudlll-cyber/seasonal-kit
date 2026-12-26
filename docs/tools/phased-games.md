# A game with phases in real time

A testing technique for games whose phases run on timers, moved out of the HANDBOOK on 2026-12-22 (K208).

## A game with phases in real time (since v0.48.0)

A game whose rounds run on clocks (a countdown, a round, a hold, a pause) must not wait for those
clocks in every browser spec. Mini Games' serial browser jobs took 12.9 and 12.7 minutes, most of
it waiting for phases to end. **Its specs run with shortened test settings, and one spec plays the
real timings end to end.** That one spec stays (it is what proves the real values and their order
work together); it runs in the nightly suite or a job of its own, never as a step every other
spec waits behind.

**What a phased game shortens** (each is a setting the server reads at start, never a header or
query a player could send, and refused when the server runs in production):

| Setting              | What a spec waits for without it                             |
| -------------------- | ------------------------------------------------------------ |
| countdown            | the seconds before a round starts (3, 2, 1, go)              |
| round length         | the play phase, until the clock ends it by itself            |
| hold                 | a result or a reveal kept on screen before the game moves on |
| pause between rounds | the wait in the lobby or the break before the next round     |

**Shorten the round length first** (since v0.49.1): it is the longest of the four and the one a
spec cannot play through any faster, so it pays most; then the countdown, the hold and the
pause. Mini Games' measurement is the why: nine Mind Games journeys took 11.9 minutes in real
time; shortening the settings brought journeys 43 and 44 from 52 seconds and 2.2 minutes to 38
seconds and 1.4 minutes. Where only the hold shrank, the gain was seconds, so a game that shortens
the hold alone has changed little.

A join window, a reconnect grace or any other timer that decides when a state changes is one more
of them: shorten it the same way.

**How to pick the lowest value that still tests the rule:**

1. Name the rule each spec checks in that phase (the countdown shows numbers falling and then the
   round starts; the round ends by itself; the result stays until the hold is over; the pause is
   shown). The value must let the spec see exactly that.
2. Measure what the spec does inside the phase (a click, a message to the server and back, one
   animation) on the slowest runner, such as CI. The lowest value is that time with a margin of
   three, and never less than what the rule needs to be seen: a countdown needs two ticks for
   "falling", a hold needs to outlast one assertion.
3. Keep the order and the ratios the rules use: a hold stays shorter than the round it sits in,
   and a rule such as "a late join is allowed in the first third of the round" keeps its third.
4. A spec that fails only because a phase ended early is a value too low: raise that one setting.
   Retries and sleeps are not the fix (a flaky test is fixed at its cause, the first time).
5. What is about the time itself (the last second, the edge of a window, a clock that is held)
   is tested on the real value in the one real-time spec, or on a held clock without waiting
   ([sk-compare.md](sk-compare.md) "A held clock"), not by lowering a setting until the edge is lost.
