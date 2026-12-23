export function read(key) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function write(key, value) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    return;
  }
}

export function erase(key) {
  try {
    sessionStorage.removeItem(key);
  } catch {
    return;
  }
}
