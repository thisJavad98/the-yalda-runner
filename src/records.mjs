export const SCORE_KEY = 'yalda-runner.score.v1';
export const SOUND_KEY = 'yalda-runner.sound';

function count(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

export function readRecord() {
  try {
    const saved = localStorage.getItem(SCORE_KEY);
    let record;

    try {
      record = JSON.parse(saved);
    } catch {
      record = null;
    }

    const last = count(record?.last);
    return { best: Math.max(count(record?.best), last), last, available: true };
  } catch {
    return { best: 0, last: 0, available: false };
  }
}

export function saveRecord(previous, score, finished) {
  const current = readRecord();
  const best = Math.max(previous.best, current.best, score);
  const last = finished ? score : current.available ? current.last : previous.last;
  if (!finished && best === current.best && current.available) {
    return { best, last, available: true };
  }

  try {
    localStorage.setItem(SCORE_KEY, JSON.stringify({ best, last }));
    return { best, last, available: true };
  } catch {
    return { best, last, available: false };
  }
}

export function readSound() {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
}
