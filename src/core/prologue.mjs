// The prototype begins during the morning tutorial on the day of the fall.
const periods = ['morning', 'noon', 'afternoon', 'dusk', 'night'];
const saveKey = 'meteor-game:prologue';

export function createPrologue() {
  return {version: 1, period: 'morning', shelvesTidied: false};
}

function checkState(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    throw new TypeError('Prologue state must be an object');
  }
  if (state.version !== 1) throw new RangeError('Unsupported prologue version');
  if (!periods.includes(state.period)) throw new RangeError('Unknown prologue period');
  if (typeof state.shelvesTidied !== 'boolean') throw new TypeError('shelvesTidied must be boolean');
}

// Effects belong to this transition only. Replaying a completed action emits none.
export function applyPrologueAction(state, action) {
  checkState(state);
  if (action?.type === 'tidy_shelves') {
    if (state.shelvesTidied) return {state, events: []};
    return {state: {...state, shelvesTidied: true}, events: ['shelves_tidied']};
  }
  if (action?.type !== 'advance_time') throw new TypeError('Unknown prologue action');

  const current = periods.indexOf(state.period);
  const next = periods.indexOf(action.to);
  if (next < 0) throw new RangeError('Unknown target period');
  if (next <= current) return {state, events: []};
  if (next !== current + 1) throw new RangeError('Advance one period at a time');
  return {state: {...state, period: action.to}, events: action.to === 'dusk' ? ['meteor_fell'] : []};
}

function snapshot(state) {
  checkState(state);
  return {version: state.version, period: state.period, shelvesTidied: state.shelvesTidied};
}

// The caller supplies a synchronous Storage-compatible object.
export function savePrologue(storage, state) {
  storage.setItem(saveKey, JSON.stringify(snapshot(state)));
}

export function loadPrologue(storage) {
  const text = storage.getItem(saveKey);
  if (text === null) return null;
  if (typeof text !== 'string') throw new TypeError('Expected a JSON save string');
  return snapshot(JSON.parse(text));
}
