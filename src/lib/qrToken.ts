function hashToken(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
}

export function getBranchQrToken(branchId: string, offsetWindows = 0): string {
  const windowIndex = Math.floor(Date.now() / 30000) + offsetWindows;
  const code = hashToken(`barbershop-qr:${branchId}:${windowIndex}`);
  return `BS-${branchId.toUpperCase()}-${code}`;
}

export function isValidBranchQrToken(branchId: string, token: string): boolean {
  const normalized = token.trim().toUpperCase();
  if (!normalized) return false;
  return (
    normalized === getBranchQrToken(branchId, 0) ||
    normalized === getBranchQrToken(branchId, -1)
  );
}

export function getSecondsUntilNextQrWindow(): number {
  return 30 - (Math.floor(Date.now() / 1000) % 30);
}
