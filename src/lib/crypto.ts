import { PublicKeyCoordinates } from "@/types/crypto";

const ECDSA_CURVE = "P-256"; // NIST P-256 (secp256r1)
const HASH_ALGO = "SHA-256";

// ============================================================================
// 1. UTILITAS KONVERSI BUFFER (Hex, Base64, Base64URL, PEM, Download)
// ============================================================================

export function bufferToHex(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function bufferToBase64(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToBuffer(base64: string): Uint8Array {
  const binary = atob(base64.replace(/\s+/g, ""));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function base64UrlToHex(base64Url: string): string {
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
  return bufferToHex(base64ToBuffer(padded));
}

function formatAsPem(base64: string, label: "PRIVATE KEY" | "PUBLIC KEY"): string {
  const lines = base64.match(/.{1,64}/g) || [];
  return `-----BEGIN ${label}-----\n${lines.join("\n")}\n-----END ${label}-----`;
}

function stripPemHeaders(pem: string): string {
  return pem
    .replace(/-----BEGIN [A-Z ]+-----/g, "")
    .replace(/-----END [A-Z ]+-----/g, "")
    .replace(/\s+/g, "");
}

export function downloadTextFile(
  content: string,
  filename: string,
  mimeType = "text/plain;charset=utf-8"
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

// ============================================================================
// 2. MANAJEMEN PASANGAN KUNCI ECDSA P-256 (d dan Q)
// ============================================================================

/**
 * Membangkitkan pasangan kunci ECDSA P-256 menggunakan CSPRNG internal Web Crypto API.
 * Kunci Privat (d) digunakan khusus untuk ECDSA Signing.
 * Kunci Publik (Q) digunakan khusus untuk ECDSA Verification.
 */
export async function generateEcdsaKeyPair(): Promise<CryptoKeyPair> {
  return window.crypto.subtle.generateKey(
    {
      name: "ECDSA",
      namedCurve: ECDSA_CURVE,
    },
    true,
    ["sign", "verify"]
  );
}

export async function exportPrivateKeyToPem(privateKey: CryptoKey): Promise<string> {
  const exported = await window.crypto.subtle.exportKey("pkcs8", privateKey);
  return formatAsPem(bufferToBase64(exported), "PRIVATE KEY");
}

export async function exportPublicKeyToPem(publicKey: CryptoKey): Promise<string> {
  const exported = await window.crypto.subtle.exportKey("spki", publicKey);
  return formatAsPem(bufferToBase64(exported), "PUBLIC KEY");
}

export async function exportKeyToJwk(key: CryptoKey): Promise<JsonWebKey> {
  return window.crypto.subtle.exportKey("jwk", key);
}

/**
 * Mengekstrak koordinat titik kurva eliptik Kunci Publik Q(x, y) dari JWK.
 */
export async function extractPublicKeyCoordinates(
  publicKey: CryptoKey
): Promise<PublicKeyCoordinates> {
  const jwk = await window.crypto.subtle.exportKey("jwk", publicKey);
  if (!jwk.x || !jwk.y) {
    throw new Error("Koordinat x dan y tidak ditemukan pada Kunci Publik.");
  }
  return {
    xBase64Url: jwk.x,
    yBase64Url: jwk.y,
    xHex: base64UrlToHex(jwk.x),
    yHex: base64UrlToHex(jwk.y),
  };
}

/**
 * Memuat Kunci Privat dari teks file .pem (PKCS#8) atau .jwk.
 * Kunci Privat tetap berada di memori browser pengguna dan tidak dikirim ke server mana pun.
 */
export async function importPrivateKey(content: string): Promise<CryptoKey> {
  const trimmed = content.trim();

  if (trimmed.startsWith("{")) {
    const jwk: JsonWebKey = JSON.parse(trimmed);
    if (!jwk.d) {
      throw new Error(
        "Berkas JWK tidak memuat skalar privat (d). Pastikan Anda memilih Kunci Privat."
      );
    }
    return window.crypto.subtle.importKey(
      "jwk",
      jwk,
      { name: "ECDSA", namedCurve: ECDSA_CURVE },
      true,
      ["sign"]
    );
  }

  if (trimmed.includes("BEGIN PRIVATE KEY")) {
    const binaryDer = base64ToBuffer(stripPemHeaders(trimmed));
    return window.crypto.subtle.importKey(
      "pkcs8",
      binaryDer.buffer as ArrayBuffer,
      { name: "ECDSA", namedCurve: ECDSA_CURVE },
      true,
      ["sign"]
    );
  }

  throw new Error(
    "Format Kunci Privat tidak dikenali. Gunakan berkas .pem (PKCS#8) atau .jwk."
  );
}

/**
 * Memuat Kunci Publik dari teks file .pem (SPKI) atau .jwk.
 */
export async function importPublicKey(content: string): Promise<CryptoKey> {
  const trimmed = content.trim();

  if (trimmed.startsWith("{")) {
    const jwk: JsonWebKey = JSON.parse(trimmed);
    const { d: _omitted, key_ops: _ops, ...publicJwk } = jwk;
    return window.crypto.subtle.importKey(
      "jwk",
      { ...publicJwk, key_ops: ["verify"] },
      { name: "ECDSA", namedCurve: ECDSA_CURVE },
      true,
      ["verify"]
    );
  }

  if (trimmed.includes("BEGIN PUBLIC KEY")) {
    const binaryDer = base64ToBuffer(stripPemHeaders(trimmed));
    return window.crypto.subtle.importKey(
      "spki",
      binaryDer.buffer as ArrayBuffer,
      { name: "ECDSA", namedCurve: ECDSA_CURVE },
      true,
      ["verify"]
    );
  }

  throw new Error(
    "Format Kunci Publik tidak dikenali. Gunakan berkas .pem (SPKI) atau .jwk."
  );
}

/**
 * Menurunkan Kunci Publik (Q) dari Kunci Privat (d) melalui format JWK.
 */
export async function derivePublicKeyFromPrivateKey(
  privateKey: CryptoKey
): Promise<CryptoKey> {
  const privateJwk = await window.crypto.subtle.exportKey("jwk", privateKey);
  const { d: _omittedPrivateScalar, key_ops: _ops, ...publicJwk } = privateJwk;

  return window.crypto.subtle.importKey(
    "jwk",
    { ...publicJwk, key_ops: ["verify"] },
    { name: "ECDSA", namedCurve: ECDSA_CURVE },
    true,
    ["verify"]
  );
}

// ============================================================================
// 3. HASHING SHA-256, ECDSA SIGNING (ALICE), & ECDSA VERIFICATION (BOB)
// ============================================================================

/**
 * Menghitung Message Digest SHA-256 (256-bit / 32-byte) dari berkas dokumen.
 */
export async function computeSha256(fileBuffer: ArrayBuffer): Promise<{
  hex: string;
  base64: string;
  bytes: Uint8Array;
}> {
  const hashBuffer = await window.crypto.subtle.digest(HASH_ALGO, fileBuffer);
  const bytes = new Uint8Array(hashBuffer);
  return {
    hex: bufferToHex(bytes),
    base64: bufferToBase64(bytes),
    bytes,
  };
}

/**
 * Sisi Penandatangan (Alice):
 * Menjalankan ECDSA Signing menggunakan Kunci Privat (d) dan ephemeral nonce (k)
 * yang dibangkitkan oleh CSPRNG internal browser atas hash SHA-256 dokumen.
 *
 * Web Crypto API menghasilkan tanda tangan format mentah IEEE P1363 sepanjang 64 byte
 * untuk P-256: 32 byte pertama adalah komponen r, dan 32 byte berikutnya adalah komponen s.
 */
export async function signDocument(
  fileBuffer: ArrayBuffer,
  privateKey: CryptoKey
): Promise<{
  rHex: string;
  sHex: string;
  rawBase64: string;
}> {
  const signatureBuffer = await window.crypto.subtle.sign(
    {
      name: "ECDSA",
      hash: { name: HASH_ALGO },
    },
    privateKey,
    fileBuffer
  );

  const rawBytes = new Uint8Array(signatureBuffer);
  if (rawBytes.length !== 64) {
    throw new Error(
      `Panjang tanda tangan ECDSA P-256 tidak sesuai (diharapkan 64 byte, didapat ${rawBytes.length} byte).`
    );
  }

  // Memisahkan format IEEE P1363 (r || s) menjadi komponen r (byte 0..31) dan s (byte 32..63)
  const rBytes = rawBytes.slice(0, 32);
  const sBytes = rawBytes.slice(32, 64);

  return {
    rHex: bufferToHex(rBytes),
    sHex: bufferToHex(sBytes),
    rawBase64: bufferToBase64(rawBytes),
  };
}

/**
 * Sisi Verifikator (Bob):
 * Menghitung ulang hash SHA-256 (e) dari dokumen yang diterima, lalu menjalankan
 * ECDSA Verification menggunakan (e), pasangan tanda tangan (r, s), dan Kunci Publik (Q)
 * untuk memvalidasi kesamaan koordinat (v === r).
 */
export async function verifyDocument(
  fileBuffer: ArrayBuffer,
  signatureRawBase64: string,
  publicKey: CryptoKey
): Promise<boolean> {
  const signatureBytes = base64ToBuffer(signatureRawBase64);
  if (signatureBytes.length !== 64) {
    return false;
  }

  return window.crypto.subtle.verify(
    {
      name: "ECDSA",
      hash: { name: HASH_ALGO },
    },
    publicKey,
    signatureBytes.buffer as ArrayBuffer,
    fileBuffer
  );
}
