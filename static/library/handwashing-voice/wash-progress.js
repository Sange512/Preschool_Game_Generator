export const COMPLETE = .85;
export const FIELDS = ['wet', 'soap', 'clean', 'rinsed', 'dry'];
export const TOOLS = ['water', 'soap', 'rub', 'water', 'towel'];
export function requiredMask(positions) {
  const mask = new Uint8Array(positions.length / 3);
  for (let i = 0; i < mask.length; i++) mask[i] = positions[i * 3 + 1] > -1.05 ? 1 : 0;
  return mask;
}
export function remainingIndices(hand, field, kind = null) {
  const missing = [];
  for (let i = 0; i < hand[field].length; i++) {
    if (hand.required[i] && hand[field][i] < COMPLETE && (!kind || hand.kinds[i] === kind)) missing.push(i);
  }
  return missing;
}
export function coverage(hand, field) {
  let required = 0, done = 0;
  for (let i = 0; i < hand[field].length; i++) {
    if (!hand.required[i]) continue;
    required++;
    if (hand[field][i] >= COMPLETE) done++;
  }
  return required ? done / required : 1;
}
export function completed(hands, field) {
  return hands.length === 2 && hands.every(hand => {
    for (let i = 0; i < hand[field].length; i++) if (hand.required[i] && hand[field][i] < COMPLETE) return false;
    return true;
  });
}
export function nextStage(hands, current) {
  return current < FIELDS.length && completed(hands, FIELDS[current]) ? current + 1 : current;
}
