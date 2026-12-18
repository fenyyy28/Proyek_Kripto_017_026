"use client";

import React, { useState } from "react";
import {
  FileText,
  FileCode2,
  ShieldCheck,
  ShieldX,
  AlertCircle,
  SearchCheck,
} from "lucide-react";
import {
  computeSha256,
  extractPublicKeyCoordinates,
  importPublicKey,
  verifyDocument,
} from "@/lib/crypto";
import { DetachedSignature, InspectionData, PublicKeyEntry } from "@/types/crypto";
import CryptoInspectorPanel from "./CryptoInspectorPanel";

interface VerifyDocumentTabProps {
  directory: PublicKeyEntry[];
  onInspectionUpdate: (data: InspectionData) => void;
}

interface VerificationResult {
  isValid: boolean;
  computedHashHex: string;
  referenceHashHex: string;
  hashMatches: boolean;
  fileName: string;
  signerLabel: string;
  timestamp: string;
}

export default function VerifyDocumentTab({
  directory,
  onInspectionUpdate,
}: VerifyDocumentTabProps) {
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [signatureData, setSignatureData] = useState<DetachedSignature | null>(null);
  const [signatureFileName, setSignatureFileName] = useState<string | null>(null);
  const [keySourceMode, setKeySourceMode] = useState<"DIRECTORY" | "MANUAL">("DIRECTORY");
  const [selectedDirectoryKeyId, setSelectedDirectoryKeyId] = useState<string>("");
  const [manualPublicKeyText, setManualPublicKeyText] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [localInspection, setLocalInspection] = useState<InspectionData | null>(null);

  const handleSignatureFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setVerificationResult(null);

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as DetachedSignature;
      if (!parsed.signature?.rawBase64 || !parsed.signature?.r || !parsed.signature?.s) {
        throw new Error("Struktur berkas tanda tangan tidak valid.");
      }
      setSignatureData(parsed);
      setSignatureFileName(file.name);
    } catch {
      setError(
        "Gagal membaca berkas tanda tangan. Pastikan memilih berkas .sig.json atau .sig yang valid."
      );
      setSignatureData(null);
      setSignatureFileName(null);
    }
  };

  const handleManualPublicKeyFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setManualPublicKeyText(text);
    setError(null);
  };

  const handleVerify = async () => {
    if (!documentFile) {
      setError("Silakan unggah dokumen yang diterima terlebih dahulu.");
      return;
    }
    if (!signatureData) {
      setError("Silakan unggah berkas tanda tangan (.sig.json atau .sig).");
      return;
    }

    let publicKeyRaw = "";
    let usedSignerLabel = signatureData.signer?.label || "Tidak Diketahui";

    if (keySourceMode === "DIRECTORY") {
      const entry = directory.find((k) => k.id === selectedDirectoryKeyId);
      if (!entry) {
        setError(
          "Silakan pilih Kunci Publik pengirim dari Direktori, atau beralih ke mode Unggah Manual."
        );
        return;
      }
      publicKeyRaw = entry.pem;
      usedSignerLabel = entry.label;
    } else {
      if (!manualPublicKeyText.trim()) {
        setError("Silakan tempel atau unggah Kunci Publik pengirim (.pem atau .jwk).");
        return;
      }
      publicKeyRaw = manualPublicKeyText;
    }

    setIsVerifying(true);
    setError(null);

    try {
      const fileBuffer = await documentFile.arrayBuffer();
      const publicKey = await importPublicKey(publicKeyRaw);

      const [hashResult, isValid, coordinates] = await Promise.all([
        computeSha256(fileBuffer),
        verifyDocument(fileBuffer, signatureData.signature.rawBase64, publicKey),
        extractPublicKeyCoordinates(publicKey),
      ]);

      const referenceHashHex = signatureData.fileHash || "";
      const hashMatches = hashResult.hex.toLowerCase() === referenceHashHex.toLowerCase();

      const res: VerificationResult = {
        isValid,
        computedHashHex: hashResult.hex,
        referenceHashHex,
        hashMatches,
        fileName: documentFile.name,
        signerLabel: usedSignerLabel,
        timestamp: signatureData.timestamp,
      };

      const inspection: InspectionData = {
        mode: "VERIFY",
        fileName: documentFile.name,
        sha256Hex: hashResult.hex,
        sha256Base64: hashResult.base64,
        rHex: signatureData.signature.r,
        sHex: signatureData.signature.s,
        rawSignatureBase64: signatureData.signature.rawBase64,
        publicKeyCoordinates: coordinates,
        timestamp: signatureData.timestamp,
        verificationStatus: isValid,
        signerLabel: usedSignerLabel,
      };

      setVerificationResult(res);
      setLocalInspection(inspection);
      onInspectionUpdate(inspection);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memverifikasi tanda tangan."
      );
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="border-b border-gray-100 pb-4">
          <h2 className="text-base font-semibold text-slate-900">
            Verifikasi Dokumen — Sisi Bob (Verifikator)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Menghitung ulang hash SHA-256 (<em>e</em>) dari dokumen yang diterima, lalu menjalankan
            ECDSA Verification menggunakan (<em>e</em>), pasangan tanda tangan (<em>r, s</em>), dan
            Kunci Publik pengirim (<em>Q</em>) untuk memvalidasi kesamaan koordinat (<em>v = r</em>).
          </p>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          {/* 1. Dokumen yang diterima */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">
              1. Dokumen yang Diterima
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50/70 px-4 py-6 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30">
              <FileText className="mb-2 h-6 w-6 text-indigo-600" />
              <span className="text-xs font-medium text-slate-800">
                {documentFile ? documentFile.name : "Pilih dokumen untuk diverifikasi"}
              </span>
              <span className="mt-1 text-[11px] text-slate-500">
                {documentFile
                  ? `${(documentFile.size / 1024).toFixed(2)} KB`
                  : "Unggah dokumen asli atau dokumen yang telah dimodifikasi"}
              </span>
              <input
                type="file"
                onChange={(e) => {
                  setDocumentFile(e.target.files?.[0] || null);
                  setVerificationResult(null);
                  setError(null);
                }}
                className="hidden"
              />
            </label>
          </div>

          {/* 2. Berkas tanda tangan */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">
              2. Berkas Tanda Tangan Terpisah (.sig.json / .sig)
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50/70 px-4 py-6 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30">
              <FileCode2 className="mb-2 h-6 w-6 text-indigo-600" />
              <span className="text-xs font-medium text-slate-800">
                {signatureFileName
                  ? signatureFileName
                  : "Pilih berkas tanda tangan (.sig.json / .sig)"}
              </span>
              <span className="mt-1 text-[11px] text-slate-500">
                {signatureData
                  ? `Penandatangan tercatat: ${signatureData.signer.label} (${signatureData.algorithm})`
                  : "Memuat nilai (r, s), algoritma, stempel waktu, dan hash referensi"}
              </span>
              <input
                type="file"
                accept=".json,.sig"
                onChange={handleSignatureFileChange}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* 3. Pilihan Kunci Publik Pengirim */}
        <div className="mt-5 space-y-3 border-t border-gray-100 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-medium text-slate-700">
              3. Kunci Publik Pengirim (<em>Q</em>)
            </label>
            <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setKeySourceMode("DIRECTORY")}
                className={`rounded-md px-3 py-1 font-medium transition ${
                  keySourceMode === "DIRECTORY"
                    ? "bg-white text-indigo-600 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Pilih dari Direktori
              </button>
              <button
                type="button"
                onClick={() => setKeySourceMode("MANUAL")}
                className={`rounded-md px-3 py-1 font-medium transition ${
                  keySourceMode === "MANUAL"
                    ? "bg-white text-indigo-600 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Unggah / Tempel Manual
              </button>
            </div>
          </div>

          {keySourceMode === "DIRECTORY" ? (
            <div>
              <select
                value={selectedDirectoryKeyId}
                onChange={(e) => {
                  setSelectedDirectoryKeyId(e.target.value);
                  setVerificationResult(null);
                }}
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                <option value="">-- Pilih Kunci Publik dari Direktori --</option>
                {directory.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.label} — Q.x: {entry.coordinates.xHex.slice(0, 16)}...
                  </option>
                ))}
              </select>
              {directory.length === 0 && (
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Direktori kosong. Publikasikan Kunci Publik di menu{" "}
                  <strong>Manajemen Kunci</strong> atau gunakan mode{" "}
                  <strong>Unggah / Tempel Manual</strong>.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex justify-end">
                <label className="cursor-pointer text-xs font-medium text-indigo-600 underline underline-offset-2 hover:text-indigo-800">
                  Unggah Berkas Kunci Publik (.pem / .jwk)
                  <input
                    type="file"
                    accept=".pem,.jwk,.json,.txt"
                    onChange={handleManualPublicKeyFile}
                    className="hidden"
                  />
                </label>
              </div>
              <textarea
                rows={4}
                value={manualPublicKeyText}
                onChange={(e) => setManualPublicKeyText(e.target.value)}
                placeholder="Tempel Kunci Publik (-----BEGIN PUBLIC KEY----- atau JSON JWK)..."
                className="w-full rounded-xl border border-gray-300 bg-white p-3 font-mono text-[11px] leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={handleVerify}
            disabled={isVerifying}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
          >
            <SearchCheck className="h-4 w-4" />
            <span>{isVerifying ? "Memverifikasi..." : "Verifikasi Tanda Tangan (ECDSA)"}</span>
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Status Hasil Verifikasi */}
        {verificationResult && (
          <div className="mt-6 space-y-5">
            <div
              className={`flex items-start gap-3.5 rounded-xl border p-5 ${
                verificationResult.isValid
                  ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                  : "border-red-300 bg-red-50 text-red-950"
              }`}
            >
              {verificationResult.isValid ? (
                <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
              ) : (
                <ShieldX className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
              )}
              <div className="space-y-1">
                <h3 className="text-sm font-bold tracking-tight">
                  {verificationResult.isValid
                    ? "VALID: Dokumen Asli & Utuh"
                    : "TIDAK VALID: Dokumen Telah Dimodifikasi / Tanda Tangan Palsu"}
                </h3>
                <p className="text-xs leading-relaxed opacity-90">
                  {verificationResult.isValid
                    ? `Verifikasi matematis ECDSA (v = r) berhasil menggunakan Kunci Publik "${verificationResult.signerLabel}". Integritas dokumen dan keaslian penandatangan terkonfirmasi.`
                    : verificationResult.hashMatches
                    ? `Hash dokumen cocok dengan metadata, tetapi verifikasi matematis ECDSA (v = r) GAGAL dengan Kunci Publik "${verificationResult.signerLabel}". Kemungkinan Kunci Publik pengirim salah atau identitas dipalsukan.`
                    : "Hash SHA-256 dokumen yang diterima tidak cocok dengan hash referensi, dan verifikasi matematis ECDSA (v = r) GAGAL. Dokumen telah mengalami perubahan setelah ditandatangani."}
                </p>
              </div>
            </div>

            {/* Perbandingan Hash SHA-256 (Visualisasi Avalanche Effect) */}
            <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-800">
                    Perbandingan Hash SHA-256 (Deteksi Avalanche Effect)
                  </h4>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Karakter hexadecimal yang berbeda ditandai dengan sorotan merah untuk
                    memperlihatkan efek longsoran (<em>avalanche effect</em>).
                  </p>
                </div>
                <span
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                    verificationResult.hashMatches
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-red-100 text-red-800"
                  }`}
                >
                  {verificationResult.hashMatches ? "Hash Identik (100%)" : "Hash Berbeda"}
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-gray-200 bg-white p-3.5">
                  <p className="mb-1.5 text-[11px] font-medium text-slate-500">
                    Hash Referensi (dari Metadata Berkas Tanda Tangan)
                  </p>
                  <p className="break-all font-mono text-xs leading-relaxed text-slate-900">
                    {verificationResult.referenceHashHex || "(Tidak tersedia di metadata)"}
                  </p>
                </div>

                <div className="rounded-lg border border-gray-200 bg-white p-3.5">
                  <p className="mb-1.5 text-[11px] font-medium text-slate-500">
                    Hash Dihitung Ulang (dari Dokumen Diterima)
                  </p>
                  <p className="break-all font-mono text-xs leading-relaxed">
                    {verificationResult.computedHashHex.split("").map((char, idx) => {
                      const refChar = verificationResult.referenceHashHex[idx];
                      const isDiff =
                        refChar !== undefined && char.toLowerCase() !== refChar.toLowerCase();
                      return (
                        <span
                          key={idx}
                          className={
                            isDiff
                              ? "rounded-sm bg-red-100 font-semibold text-red-700"
                              : "text-slate-900"
                          }
                        >
                          {char}
                        </span>
                      );
                    })}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Panel Inspeksi Langsung */}
      {localInspection && <CryptoInspectorPanel data={localInspection} compact />}
    </div>
  );
}
