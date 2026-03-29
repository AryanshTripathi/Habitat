export function newId(): string {
  const anyCrypto = globalThis.crypto as undefined | { randomUUID?: () => string };
  if (anyCrypto?.randomUUID) return anyCrypto.randomUUID();
  // Fallback: good-enough unique id for local-first offline app.
  return `h_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

