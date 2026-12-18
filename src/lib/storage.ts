import type { MuseumWallEntry } from "@/types/game";

export const DEMO_VAULT_KEY = "FORGE-8XPM";

const KEYS = {
  streak: "forger_streak_v1",
  lastPlayedDate: "forger_last_played_date_v1",
  localScores: "forger_local_scores_v1",
  passUnlocked: "forger_pass_unlocked_v1",
  activeVaultKey: "forger_active_vault_key_v1",
  mintedVaultKeys: "forger_minted_vault_keys_v1",
  passPlan: "forger_pass_plan_v1",
  museumWall: "forger_museum_wall_v1",
} as const;

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getYesterdayDateKey(): string {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getStoredStreak(): number {
  if (!isBrowser()) return 0;
  const raw = window.localStorage.getItem(KEYS.streak);
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function recordDailyHeistStreak(): number {
  if (!isBrowser()) return 1;
  const today = getTodayDateKey();
  const yesterday = getYesterdayDateKey();
  const lastDate = window.localStorage.getItem(KEYS.lastPlayedDate);
  const current = getStoredStreak();

  if (lastDate === today) {
    const safe = Math.max(1, current);
    window.localStorage.setItem(KEYS.streak, String(safe));
    return safe;
  }

  const next = lastDate === yesterday ? current + 1 : 1;
  window.localStorage.setItem(KEYS.streak, String(next));
  window.localStorage.setItem(KEYS.lastPlayedDate, today);
  return next;
}

export function getLocalSessionScores(): number[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(KEYS.localScores);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((n): n is number => typeof n === "number" && Number.isFinite(n))
      : [];
  } catch {
    return [];
  }
}

export function appendLocalSessionScore(scoreUsd: number): number[] {
  const scores = getLocalSessionScores();
  const updated = [...scores.slice(-49), scoreUsd];
  if (isBrowser()) {
    window.localStorage.setItem(KEYS.localScores, JSON.stringify(updated));
  }
  return updated;
}

export function isPassUnlocked(): boolean {
  if (!isBrowser()) return false;
  return window.localStorage.getItem(KEYS.passUnlocked) === "true";
}

export function getActiveVaultKey(): string | null {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(KEYS.activeVaultKey);
}

function getMintedKeys(): string[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(KEYS.mintedVaultKeys);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((k): k is string => typeof k === "string")
      : [];
  } catch {
    return [];
  }
}

export function mintVaultKey(planId: string): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  const key = `FORGE-${suffix}`;

  if (isBrowser()) {
    const existing = getMintedKeys();
    const updated = Array.from(new Set([...existing, key]));
    window.localStorage.setItem(KEYS.mintedVaultKeys, JSON.stringify(updated));
    window.localStorage.setItem(KEYS.activeVaultKey, key);
    window.localStorage.setItem(KEYS.passUnlocked, "true");
    window.localStorage.setItem(KEYS.passPlan, planId);
  }

  return key;
}

export function restoreVaultKey(input: string): {
  ok: boolean;
  normalizedKey: string;
  error?: string;
} {
  const normalized = input.trim().toUpperCase();
  if (!normalized) {
    return { ok: false, normalizedKey: "", error: "Enter a Vault Key (e.g., FORGE-8XPM)." };
  }

  const minted = getMintedKeys();
  const isDemo = normalized === DEMO_VAULT_KEY;
  const isMinted = minted.includes(normalized);

  if (!isDemo && !isMinted) {
    return {
      ok: false,
      normalizedKey: normalized,
      error: "Key not recognized. Try your receipt key or demo key FORGE-8XPM.",
    };
  }

  if (isBrowser()) {
    window.localStorage.setItem(KEYS.passUnlocked, "true");
    window.localStorage.setItem(KEYS.activeVaultKey, normalized);
  }

  return { ok: true, normalizedKey: normalized };
}

export function getMuseumWall(): MuseumWallEntry[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(KEYS.museumWall);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MuseumWallEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveMuseumWallEntries(entries: MuseumWallEntry[]): MuseumWallEntry[] {
  const existing = getMuseumWall();
  // Keep latest 18 forgeries to stay comfortably within localStorage quota
  const merged = [...entries, ...existing].slice(0, 18);
  if (isBrowser()) {
    try {
      window.localStorage.setItem(KEYS.museumWall, JSON.stringify(merged));
    } catch {
      // If quota is tight, trim further and retry
      try {
        window.localStorage.setItem(
          KEYS.museumWall,
          JSON.stringify(merged.slice(0, 8))
        );
      } catch {
        // Ignore storage overflow
      }
    }
  }
  return merged;
}

export function resetDemoStorage(): void {
  if (!isBrowser()) return;
  for (const key of Object.values(KEYS)) {
    window.localStorage.removeItem(key);
  }
}
