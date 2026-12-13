// What the app says through vibration. The core owns the names, patterns and timing; each app plays them on
// its own motor (haptic-cues).
const pulse = (ms, pauseMs = 0, strength = 0.7) => ({ ms, pauseMs, strength });
const pattern = (pulses, repeat) => ({ pulses, ...repeat });

// "Rising" and "falling" are two touching pulses of different strength.
export const HAPTICS = {
  listening_on: pattern([pulse(17, 0, 0.4), pulse(18, 0, 1)]),
  listening_off: pattern([pulse(15, 0, 1), pulse(15, 0, 0.4)]),
  tilted: pattern([pulse(20, 60), pulse(20)], { everyMs: 350 }),
  centred: pattern([pulse(20)], { everyMs: 150, forMs: 1000 }),
  captured: pattern([pulse(50, 60), pulse(80)]),
  working: pattern([pulse(20, 0, 0.3)], { everyMs: 600 }),
  move: pattern([pulse(25)], { everyMs: 600 }),
  distance: pattern([pulse(25)], { everyMs: 500 }),
  turn_over: pattern([pulse(60, 80), pulse(60)]),
  several: pattern([pulse(40, 80), pulse(40)]),
  caution: pattern([pulse(100, 100), pulse(100, 100), pulse(100)]),
  stuck: pattern([pulse(300)]),
  expired: pattern([pulse(90, 70, 1), pulse(90, 70, 1), pulse(90, 70, 1), pulse(120, 0, 1)]),
  count: pattern([pulse(40, 250)]), // one tap; patternOf repeats it for each pill
  // Path screen (obstacle-alerts): strengths are the source's amplitudes / 255. The core repeats mid and near itself.
  path_clear: pattern([pulse(25, 0, 0.47)]),
  path_mid: pattern([pulse(30, 0, 0.51)], { everyMs: 1500 }),
  path_near: pattern([pulse(30, 0, 0.63)], { everyMs: 500 }),
  path_danger: pattern([pulse(90, 70, 1), pulse(90, 70, 1), pulse(120, 0, 1)]),
};

const MAX_TAPS = 10;
const BEFORE_SPEECH_MS = { expired: 450, path_danger: 450 };
const SILENCE_MS = 120;

// The pattern to play. For `count` it has one tap per pill, and is null outside 1 to 10.
export function patternOf(name, count) {
  if (name !== 'count') return HAPTICS[name] ?? null;
  if (!Number.isInteger(count) || count < 1 || count > MAX_TAPS) return null;
  const [tap] = HAPTICS.count.pulses;
  return pattern(Array.from({ length: count }, (_, i) => ({ ...tap, pauseMs: i === count - 1 ? 0 : tap.pauseMs })));
}

// One play of the pattern, in ms.
export const lengthOf = (name, count) => (patternOf(name, count)?.pulses ?? []).reduce((ms, p) => ms + p.ms + p.pauseMs, 0);

// A vibration that fails changes nothing that is said or shown.
function quietly(act) {
  try { Promise.resolve(act()).catch(() => {}); } catch { /* the answer matters, the buzz does not */ }
}

// Asks for a cue and waits until speech may start: the pattern, then its silence.
export async function play(ports, name, count) {
  if (!ports.haptic || !patternOf(name, count)) return;
  quietly(() => ports.haptic(name, count ? { count } : undefined));
  await ports.sleep(lengthOf(name, count) + (BEFORE_SPEECH_MS[name] ?? SILENCE_MS));
}

export const stop = (ports) => quietly(() => ports.stopHaptics?.());
