// Until sign-in exists (CT-22), everything a visitor makes is saved in his own browser, under keys that start "ct:".

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`ct:${key}`);
    return raw === null ? fallback : { ...fallback, ...(JSON.parse(raw) as T) };
  } catch {
    return fallback;
  }
}

export function save<T>(key: string, value: T): void {
  try {
    localStorage.setItem(`ct:${key}`, JSON.stringify(value));
  } catch {
    // storage full or blocked: the page still works, it just forgets on reload
  }
}
