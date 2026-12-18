"use client";

import React, { useState } from "react";
import {
  KeyRound,
  Download,
  UploadCloud,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import {
  generateEcdsaKeyPair,
  exportPrivateKeyToPem,
  exportPublicKeyToPem,
  exportKeyToJwk,
  extractPublicKeyCoordinates,
  downloadTextFile,
} from "@/lib/crypto";
import { PublicKeyCoordinates, PublicKeyEntry } from "@/types/crypto";

interface KeyManagerTabProps {
  directory: PublicKeyEntry[];
  onPublishKey: (entry: PublicKeyEntry) => void;
  onDeleteKey: (id: string) => void;
}

interface GeneratedPairState {
  privatePem: string;
  publicPem: string;
  privateJwk: JsonWebKey;
  publicJwk: JsonWebKey;
  coordinates: PublicKeyCoordinates;
}

export default function KeyManagerTab({
  directory,
  onPublishKey,
  onDeleteKey,
}: KeyManagerTabProps) {
  const [ownerLabel, setOwnerLabel] = useState("Alice");
  const [formatView, setFormatView] = useState<"PEM" | "JWK">("PEM");
  const [generated, setGenerated] = useState<GeneratedPairState | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [publishMessage, setPublishMessage] = useState<string | null>(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setPublishMessage(null);
    try {
      const pair = await generateEcdsaKeyPair();
      const [privatePem, publicPem, privateJwk, publicJwk, coordinates] = await Promise.all([
        exportPrivateKeyToPem(pair.privateKey),
        exportPublicKeyToPem(pair.publicKey),
        exportKeyToJwk(pair.privateKey),
        exportKeyToJwk(pair.publicKey),
        extractPublicKeyCoordinates(pair.publicKey),
      ]);

      setGenerated({
        privatePem,
        publicPem,
        privateJwk,
        publicJwk,
        coordinates,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const sanitizedFilePrefix = (ownerLabel.trim() || "user")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "_");

  const handleDownloadPrivateKey = (ext: "pem" | "jwk") => {
    if (!generated) return;
    if (ext === "pem") {
      downloadTextFile(generated.privatePem, `${sanitizedFilePrefix}_private_key.pem`);
    } else {
      downloadTextFile(
        JSON.stringify(generated.privateJwk, null, 2),
        `${sanitizedFilePrefix}_private_key.jwk`,
        "application/json"
      );
    }
  };

  const handleDownloadPublicKey = (ext: "pem" | "jwk") => {
    if (!generated) return;
    if (ext === "pem") {
      downloadTextFile(generated.publicPem, `${sanitizedFilePrefix}_public_key.pem`);
    } else {
      downloadTextFile(
        JSON.stringify(generated.publicJwk, null, 2),
        `${sanitizedFilePrefix}_public_key.jwk`,
        "application/json"
      );
    }
  };

  const handlePublish = () => {
    if (!generated) return;
    const label = ownerLabel.trim() || "Pengguna Tanpa Nama";
    const entry: PublicKeyEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      label,
      pem: generated.publicPem,
      jwk: generated.publicJwk,
      coordinates: generated.coordinates,
      createdAt: new Date().toISOString(),
    };
    onPublishKey(entry);
    setPublishMessage(`Kunci Publik milik "${label}" berhasil dipublikasikan ke Direktori.`);
  };

  return (
    <div className="space-y-6">
      {/* Bagian Pembangkitan Pasangan Kunci */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Pembangkit Pasangan Kunci ECDSA (NIST P-256)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Membangkitkan Kunci Privat (<em>d</em>) dan Kunci Publik (<em>Q</em>) secara lokal di
              browser menggunakan Web Crypto API CSPRNG.
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setFormatView("PEM")}
              className={`rounded-md px-3 py-1 font-medium transition ${
                formatView === "PEM"
                  ? "bg-white text-indigo-600 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              PEM
            </button>
            <button
              type="button"
              onClick={() => setFormatView("JWK")}
              className={`rounded-md px-3 py-1 font-medium transition ${
                formatView === "JWK"
                  ? "bg-white text-indigo-600 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              JWK
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="owner-label" className="block text-xs font-medium text-slate-700">
              Identitas / Label Pemilik Kunci
            </label>
            <input
              id="owner-label"
              type="text"
              value={ownerLabel}
              onChange={(e) => setOwnerLabel(e.target.value)}
              placeholder="Contoh: Alice"
              className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {isGenerating ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <KeyRound className="h-4 w-4" />
            )}
            <span>Bangkitkan Pasangan Kunci Baru</span>
          </button>
        </div>

        {generated && (
          <div className="mt-6 space-y-5">
            {/* Peringatan Kunci Privat */}
            <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">
                  Peringatan Keamanan: Jaga Kerahasiaan Kunci Privat (d)
                </p>
                <p className="mt-0.5 leading-relaxed text-amber-800">
                  Kunci Privat ini hanya ada di memori browser Anda dan tidak pernah dikirim ke
                  server mana pun. Segera unduh sebagai berkas lokal dan jangan pernah membagikannya
                  kepada pihak lain.
                </p>
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              {/* Kartu Kunci Privat */}
              <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Kunci Privat (<em>d</em>) — Rahasia
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Format: {formatView === "PEM" ? "PKCS#8 PEM" : "JWK (memuat skalar d)"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDownloadPrivateKey("pem")}
                      className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-gray-100"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>.pem</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPrivateKey("jwk")}
                      className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-gray-100"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>.jwk</span>
                    </button>
                  </div>
                </div>
                <pre className="max-h-52 overflow-auto rounded-lg border border-gray-200 bg-white p-3 font-mono text-[11px] leading-relaxed text-slate-800">
                  {formatView === "PEM"
                    ? generated.privatePem
                    : JSON.stringify(generated.privateJwk, null, 2)}
                </pre>
              </div>

              {/* Kartu Kunci Publik */}
              <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Kunci Publik (<em>Q</em>) — Dapat Dibagikan
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Format: {formatView === "PEM" ? "SPKI PEM" : "JWK (koordinat x, y)"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDownloadPublicKey("pem")}
                      className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-gray-100"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>.pem</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPublicKey("jwk")}
                      className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-gray-100"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>.jwk</span>
                    </button>
                  </div>
                </div>
                <pre className="max-h-52 overflow-auto rounded-lg border border-gray-200 bg-white p-3 font-mono text-[11px] leading-relaxed text-slate-800">
                  {formatView === "PEM"
                    ? generated.publicPem
                    : JSON.stringify(generated.publicJwk, null, 2)}
                </pre>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-indigo-200/80 bg-indigo-50/60 px-4 py-3">
              <div className="text-xs text-slate-700">
                Publikasikan Kunci Publik ke Direktori Lokal agar verifikator (Bob) dapat langsung
                memilihnya saat verifikasi.
              </div>
              <button
                type="button"
                onClick={handlePublish}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-indigo-700"
              >
                <UploadCloud className="h-4 w-4" />
                <span>Publikasikan ke Direktori ({ownerLabel.trim() || "Pengguna"})</span>
              </button>
            </div>

            {publishMessage && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>{publishMessage}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Direktori Kunci Publik (localStorage) */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Direktori Kunci Publik (Simulasi Lokal)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Daftar Kunci Publik yang tersimpan di <code className="font-mono">localStorage</code>{" "}
              browser ({directory.length} entri).
            </p>
          </div>
        </div>

        {directory.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">
            Belum ada Kunci Publik di direktori. Bangkitkan pasangan kunci di atas lalu klik{" "}
            <strong>Publikasikan ke Direktori</strong>.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-gray-100">
            {directory.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{entry.label}</span>
                    <span className="rounded border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono text-[10px] font-medium text-indigo-700">
                      P-256
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(entry.createdAt).toLocaleString("id-ID")}
                    </span>
                  </div>
                  <p className="truncate font-mono text-[11px] text-slate-500">
                    Q.x: {entry.coordinates.xHex}
                  </p>
                  <p className="truncate font-mono text-[11px] text-slate-500">
                    Q.y: {entry.coordinates.yHex}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        entry.pem,
                        `${entry.label.toLowerCase().replace(/[^a-z0-9_-]+/g, "_")}_public_key.pem`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-gray-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Unduh PEM</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteKey(entry.id)}
                    className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:border-red-200 hover:bg-red-50"
                    title="Hapus dari direktori"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
