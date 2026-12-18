import { PublicKeyEntry } from "@/types/crypto";

const STORAGE_KEY = "ecdsa_public_key_directory_v1";

export function getPublicKeyDirectory(): PublicKeyEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PublicKeyEntry[]) : [];
  } catch {
    return [];
  }
}

export function savePublicKeyToDirectory(entry: PublicKeyEntry): PublicKeyEntry[] {
  const current = getPublicKeyDirectory();
  const updated = [entry, ...current.filter((item) => item.id !== entry.id)];
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function removePublicKeyFromDirectory(id: string): PublicKeyEntry[] {
  const updated = getPublicKeyDirectory().filter((item) => item.id !== id);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}
