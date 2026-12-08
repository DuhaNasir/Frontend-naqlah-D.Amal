const key = "naqlah-live-token-v1";

export function readLiveToken() {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeLiveToken(token) {
  if (token === null) sessionStorage.removeItem(key);
  else sessionStorage.setItem(key, token);
}
