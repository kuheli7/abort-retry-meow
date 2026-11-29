// Glitch remembers the last twelve addresses in this browser.
const KEY = 'disk404';

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
}

function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // The current visit still works when browser storage is unavailable.
  }
}

export function countVisit() {
  const data = load();
  data.visits = (Number(data.visits) || 0) + 1;
  save(data);
  return data.visits;
}

function entries(data) {
  if (!Array.isArray(data.lost)) return [];
  // Older disks numbered their labels from oldest to newest at display time.
  return data.lost.map((item, index) => ({ no: data.lost.length - index - 1, ...item }));
}

export function rememberLost(path, href = path) {
  const data = load();
  const list = entries(data);
  const previous = list.find((item) => (item.href ?? item.path) === href);
  const no = previous?.no ?? 1 + Math.max(-1, ...list.map((item) => item.no));
  const record = { no, path, href, at: new Date().toISOString() };
  data.lost = [record, ...list.filter((item) => item !== previous)].slice(0, 12);
  save(data);
  return record;
}

export function lostList() {
  return entries(load());
}

export function forgetAll() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Storage may be disabled.
  }
}
