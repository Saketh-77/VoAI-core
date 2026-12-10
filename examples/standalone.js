// The smallest host for dist/voai-core.js: no camera, speaker or network. It asks one question and prints what
// the app would say and show. Load voai-core.js first, then this file. In JavaScriptCore on a Mac:
//   /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc voai-core.js examples/standalone.js
(async () => {
  const out = typeof print === 'function' ? print : console.log;
  const reading = {
    ...VoAICore.emptyReading(),
    name: 'Dolo 650', expiry: { year: 2027, month: 2, day: null }, labelId: VoAICore.labelIdOf('Dolo 650', { year: 2027, month: 2 }),
    lines: [{ text: 'Dolo 650', score: 0.99, box: { x: 500, y: 300, w: 250, h: 60 } }], frame: { width: 1280, height: 720 },
  };
  let view = null;
  const assistant = VoAICore.createAssistant({
    capture: async () => ({ reading, quality: { sharpness: 300, contrast: 60, brightness: 120, motion: 2 } }),
    countTablets: null,
    agent: null,
    say: async (text, lang, onStart) => { onStart?.(); out(`SAY [${lang}] ${text}`); return 'end'; },
    stopSpeaking: () => {},
    cloud: async () => ({ error: 'unavailable' }),
    cloudState: () => ({ enabled: false, keyConfigured: false, online: false }),
    dial: () => false,
    now: () => 0,
    sleep: async () => {},
    timer: () => () => {},
    today: () => ({ year: 2026, month: 12, day: 10 }),
    onView: (next) => { view = next; },
    log: () => {},
    using: () => {},
  });
  await assistant.hear({ text: 'when does this expire', sttLang: 'en-IN', probability: 1 });
  out(`SHOW screen ${view.screen} ${JSON.stringify(view.tiles)}`);
})();
