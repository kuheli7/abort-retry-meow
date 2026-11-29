// Everything Glitch remembers lives in one localStorage key, on this device only.
// Storage can be blocked (private modes, strict settings); then the disk simply forgets.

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
    /* blocked or full: nothing to do */
  }
}

export function get(key, fallback) {
  const value = load()[key];
  return value === undefined ? fallback : value;
}

export function set(key, value) {
  const data = load();
  data[key] = value;
  save(data);
}

/** Counts visits to the 404 screen and returns the new total. */
export function countVisit() {
  const visits = get('visits', 0) + 1;
  set('visits', visits);
  return visits;
}

/** Keeps the last 12 lost addresses, newest first. */
export function rememberLost(path) {
  const list = get('lost', []).filter((item) => item.path !== path);
  list.unshift({ path, at: new Date().toISOString() });
  set('lost', list.slice(0, 12));
}

export function lostList() {
  return get('lost', []);
}

export function forgetAll() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing stored */
  }
}
