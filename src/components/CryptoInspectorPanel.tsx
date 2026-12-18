"use client";

import React, { useState } from "react";
import { Copy, Check, Cpu, KeyRound, Fingerprint, Sigma } from "lucide-react";
import { InspectionData } from "@/types/crypto";

interface CryptoInspectorPanelProps {
  data: InspectionData | null;
  compact?: boolean;
}

export default function CryptoInspectorPanel({
  data,
  compact = false,
}: CryptoInspectorPanelProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = async (value: string, field: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1500);
  };

  if (!data) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-600">
          <Cpu className="h-5 w-5" />
        </div>
        <h3 className="text-sm font-semibold text-slate-900">
          Panel Inspeksi Kriptografi Belum Terisi
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
          Jalankan proses penandatanganan di menu <strong>Penandatanganan (Alice)</strong>,{" "}
          <strong>Verifikasi (Bob)</strong>, atau <strong>Simulasi Pengujian</strong> untuk
          mengamati nilai Message Digest SHA-256, komponen tanda tangan ECDSA (r, s), dan koordinat
          Kunci Publik Q(x, y).
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Cpu className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Panel Inspeksi Kriptografi (Transparan)
            </h3>
            <p className="text-xs text-slate-500">
              Mode:{" "}
              <span className="font-medium text-slate-800">
                {data.mode === "SIGN"
                  ? "ECDSA Signing — Sisi Alice"
                  : "ECDSA Verification — Sisi Bob"}
              </span>{" "}
              | Dokumen: <span className="font-mono text-slate-800">{data.fileName}</span>
            </p>
          </div>
        </div>
        <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-mono text-[11px] text-indigo-700">
          NIST P-256 (secp256r1) + SHA-256
        </span>
      </div>

      <div className="space-y-5 p-5">
        {!compact && (
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-xs leading-relaxed text-slate-700">
            <p className="font-semibold text-slate-900">
              Alur Matematis{" "}
              {data.mode === "SIGN" ? "ECDSA Signing (Alice)" : "ECDSA Verification (Bob)"}
            </p>
            {data.mode === "SIGN" ? (
              <p className="mt-1">
                Sistem menghitung hash SHA-256 (<em>e</em>) dari berkas dokumen, lalu Web Crypto API
                membangkitkan <em>ephemeral nonce</em> acak (<em>k</em>) melalui CSPRNG internal dan
                menghitung pasangan tanda tangan <strong>(r, s)</strong> menggunakan Kunci Privat (
                <em>d</em>). Format keluaran IEEE P1363 64-byte dipotong menjadi byte 0–31 untuk{" "}
                <strong>r</strong> dan byte 32–63 untuk <strong>s</strong>.
              </p>
            ) : (
              <p className="mt-1">
                Sistem menghitung ulang hash SHA-256 (<em>e</em>) dari dokumen yang diterima, lalu
                memasukkan (<em>e</em>), pasangan tanda tangan <strong>(r, s)</strong>, dan titik
                Kunci Publik pengirim <strong>Q(x, y)</strong> ke fungsi ECDSA Verification untuk
                memvalidasi kesamaan koordinat (<strong>v = r</strong>). Tidak ada proses dekripsi
                pada tanda tangan.
              </p>
            )}
          </div>
        )}

        {/* 1. Message Digest SHA-256 */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
            <Fingerprint className="h-3.5 w-3.5 text-indigo-600" />
            <span>1. Message Digest SHA-256 (256-bit / 32-byte)</span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <InspectorField
              label="SHA-256 (Hexadecimal — 64 karakter)"
              value={data.sha256Hex}
              copied={copiedField === "shaHex"}
              onCopy={() => handleCopy(data.sha256Hex, "shaHex")}
            />
            <InspectorField
              label="SHA-256 (Base64)"
              value={data.sha256Base64}
              copied={copiedField === "shaB64"}
              onCopy={() => handleCopy(data.sha256Base64, "shaB64")}
            />
          </div>
        </div>

        {/* 2. Komponen Tanda Tangan ECDSA (r, s) */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
            <Sigma className="h-3.5 w-3.5 text-indigo-600" />
            <span>2. Komponen Tanda Tangan ECDSA (IEEE P1363 — 64-byte)</span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <InspectorField
              label="Komponen r (Byte 0–31 / 32-byte Hex)"
              value={data.rHex}
              copied={copiedField === "rHex"}
              onCopy={() => handleCopy(data.rHex, "rHex")}
            />
            <InspectorField
              label="Komponen s (Byte 32–63 / 32-byte Hex)"
              value={data.sHex}
              copied={copiedField === "sHex"}
              onCopy={() => handleCopy(data.sHex, "sHex")}
            />
          </div>
          <InspectorField
            label="Raw Signature r || s (Base64 — 64-byte)"
            value={data.rawSignatureBase64}
            copied={copiedField === "rawSig"}
            onCopy={() => handleCopy(data.rawSignatureBase64, "rawSig")}
          />
        </div>

        {/* 3. Koordinat Kunci Publik Q(x, y) */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
            <KeyRound className="h-3.5 w-3.5 text-indigo-600" />
            <span>3. Koordinat Titik Kunci Publik Q(x, y) pada Kurva P-256</span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <InspectorField
              label="Q.x (Hexadecimal — 32-byte)"
              value={data.publicKeyCoordinates.xHex}
              copied={copiedField === "qxHex"}
              onCopy={() => handleCopy(data.publicKeyCoordinates.xHex, "qxHex")}
            />
            <InspectorField
              label="Q.y (Hexadecimal — 32-byte)"
              value={data.publicKeyCoordinates.yHex}
              copied={copiedField === "qyHex"}
              onCopy={() => handleCopy(data.publicKeyCoordinates.yHex, "qyHex")}
            />
            <InspectorField
              label="Q.x (Base64URL / JWK)"
              value={data.publicKeyCoordinates.xBase64Url}
              copied={copiedField === "qxB64"}
              onCopy={() => handleCopy(data.publicKeyCoordinates.xBase64Url, "qxB64")}
            />
            <InspectorField
              label="Q.y (Base64URL / JWK)"
              value={data.publicKeyCoordinates.yBase64Url}
              copied={copiedField === "qyB64"}
              onCopy={() => handleCopy(data.publicKeyCoordinates.yBase64Url, "qyB64")}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function InspectorField({
  label,
  value,
  copied,
  onCopy,
}: {
  label: string;
  value: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50/70 p-3">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-500">{label}</span>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-indigo-600 transition hover:bg-indigo-50 hover:text-indigo-800"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-600" />
              <span className="text-emerald-700">Disalin</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Salin</span>
            </>
          )}
        </button>
      </div>
      <p className="break-all font-mono text-xs leading-relaxed text-slate-900">{value}</p>
    </div>
  );
}
