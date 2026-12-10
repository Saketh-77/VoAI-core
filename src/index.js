// The public face of the core. The single-file build exposes exactly these as the global VoAICore.
export { createAssistant } from './assistant.js';
export { createKeyBanner } from './keybanner.js';
export { render, renderSegments, formatDate, loadReplyText } from './templates.js';
export { blankView, checkView, SCREENS } from './contract.js';
export { HAPTICS, patternOf, lengthOf } from './haptics.js';
export { isEcho } from './echo.js';
export { LANGUAGES, REGISTRY } from './language.js';
export { todayFrom } from './expiry.js';
export { emptyReading, labelIdOf } from './label.js';
export { readWith, readCloud, readOriented, countFrames, unrotate, reliableCount } from './reading.js';
export { default as strings } from '../strings.json' with { type: 'json' };
