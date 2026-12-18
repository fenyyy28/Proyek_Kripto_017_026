"use client";

import React, { useState } from "react";
import {
  FileText,
  KeyRound,
  PenTool,
  Download,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import {
  computeSha256,
  derivePublicKeyFromPrivateKey,
  downloadTextFile,
  exportPublicKeyToPem,
  extractPublicKeyCoordinates,
  importPrivateKey,
  signDocument,
} from "@/lib/crypto";
import { DetachedSignature, InspectionData } from "@/types/crypto";
import CryptoInspectorPanel from "./CryptoInspectorPanel";

interface SignDocumentTabProps {
  onInspectionUpdate: (data: InspectionData) => void;
}

export default function SignDocumentTab({ onInspectionUpdate }: SignDocumentTabProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [privateKeyText, setPrivateKeyText] = useState("");
  const [privateKeyFileName, setPrivateKeyFileName] = useState<string | null>(null);
  const [signerLabel, setSignerLabel] = useState("Alice");
  const [isSigning, setIsSigning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DetachedSignature | null>(null);
  const [localInspection, setLocalInspection] = useState<InspectionData | null>(null);

  const handleDocumentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setSelectedFile(file);
    setResult(null);
    setError(null);
  };

  const handlePrivateKeyFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setPrivateKeyText(text);
    setPrivateKeyFileName(file.name);
    setError(null);
  };

  const handleSign = async () => {
    if (!selectedFile) {
      setError("Silakan pilih dokumen yang akan ditandatangani terlebih dahulu.");
      return;
    }
    if (!privateKeyText.trim()) {
      setError("Silakan muat berkas Kunci Privat (.pem atau .jwk) milik Anda.");
      return;
    }

    setIsSigning(true);
    setError(null);

    try {
      const fileBuffer = await selectedFile.arrayBuffer();
      const privateKey = await importPrivateKey(privateKeyText);
      const derivedPublicKey = await derivePublicKeyFromPrivateKey(privateKey);

      const [hashResult, sigResult, publicKeyPem, coordinates] = await Promise.all([
        computeSha256(fileBuffer),
        signDocument(fileBuffer, privateKey),
        exportPublicKeyToPem(derivedPublicKey),
        extractPublicKeyCoordinates(derivedPublicKey),
      ]);

      const timestamp = new Date().toISOString();

      const detached: DetachedSignature = {
        algorithm: "ECDSA-P256-SHA256",
        signature: {
          r: sigResult.rHex,
          s: sigResult.sHex,
          rawBase64: sigResult.rawBase64,
        },
        timestamp,
        signer: {
          label: signerLabel.trim() || "Alice",
          publicKeyPem,
          coordinates,
        },
        fileName: selectedFile.name,
        fileHash: hashResult.hex,
      };

      const inspection: InspectionData = {
        mode: "SIGN",
        fileName: selectedFile.name,
        sha256Hex: hashResult.hex,
        sha256Base64: hashResult.base64,
        rHex: sigResult.rHex,
        sHex: sigResult.sHex,
        rawSignatureBase64: sigResult.rawBase64,
        publicKeyCoordinates: coordinates,
        timestamp,
        signerLabel: detached.signer.label,
      };

      setResult(detached);
      setLocalInspection(inspection);
      onInspectionUpdate(inspection);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menandatangani dokumen."
      );
    } finally {
      setIsSigning(false);
    }
  };

  const handleDownloadSignature = (ext: "sig.json" | "sig") => {
    if (!result) return;
    const baseName = result.fileName.replace(/\.[^/.]+$/, "");
    downloadTextFile(
      JSON.stringify(result, null, 2),
      `${baseName}.${ext}`,
      "application/json"
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="border-b border-gray-100 pb-4">
          <h2 className="text-base font-semibold text-slate-900">
            Penandatanganan Dokumen — Sisi Alice (Penandatangan)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Menghitung hash SHA-256 dokumen di browser lalu menjalankan ECDSA Signing dengan Kunci
            Privat (<em>d</em>) dan nonce acak sementara (<em>k</em>) untuk menghasilkan berkas
            tanda tangan terpisah (<em>detached signature</em>).
          </p>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          {/* Input Dokumen */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">
              1. Unggah Dokumen (PDF, DOCX, Gambar, TXT, dll.)
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50/70 px-4 py-7 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30">
              <FileText className="mb-2 h-6 w-6 text-indigo-600" />
              <span className="text-xs font-medium text-slate-800">
                {selectedFile ? selectedFile.name : "Pilih dokumen dari perangkat Anda"}
              </span>
              <span className="mt-1 text-[11px] text-slate-500">
                {selectedFile
                  ? `${(selectedFile.size / 1024).toFixed(2)} KB — Diproses lokal di browser`
                  : "Mendukung .pdf, .docx, .png, .jpg, .txt, atau berkas biner lainnya"}
              </span>
              <input type="file" onChange={handleDocumentChange} className="hidden" />
            </label>
          </div>

          {/* Input Kunci Privat */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-slate-700">
                2. Muat Kunci Privat Penandatangan (.pem / .jwk)
              </label>
              <label className="cursor-pointer text-xs font-medium text-indigo-600 underline underline-offset-2 hover:text-indigo-800">
                Unggah Berkas Kunci
                <input
                  type="file"
                  accept=".pem,.jwk,.json,.txt"
                  onChange={handlePrivateKeyFileChange}
                  className="hidden"
                />
              </label>
            </div>
            <textarea
              rows={5}
              value={privateKeyText}
              onChange={(e) => {
                setPrivateKeyText(e.target.value);
                setPrivateKeyFileName(null);
              }}
              placeholder="Tempel isi Kunci Privat (-----BEGIN PRIVATE KEY----- atau JSON JWK) atau unggah berkas di kanan atas..."
              className="w-full rounded-xl border border-gray-300 bg-white p-3 font-mono text-[11px] leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            {privateKeyFileName && (
              <p className="flex items-center gap-1.5 text-[11px] text-indigo-700">
                <KeyRound className="h-3.5 w-3.5 text-indigo-600" />
                <span>Berkas dimuat: {privateKeyFileName}</span>
              </p>
            )}
          </div>
        </div>

        {/* Label Identitas & Tombol Aksi */}
        <div className="mt-5 flex flex-col gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full sm:max-w-xs">
            <label htmlFor="signer-label" className="block text-xs font-medium text-slate-700">
              Identitas Penandatangan (Metadata)
            </label>
            <input
              id="signer-label"
              type="text"
              value={signerLabel}
              onChange={(e) => setSignerLabel(e.target.value)}
              placeholder="Contoh: Alice"
              className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <button
            type="button"
            onClick={handleSign}
            disabled={isSigning}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
          >
            <PenTool className="h-4 w-4" />
            <span>
              {isSigning ? "Menghitung & Menandatangani..." : "Tandatangani Dokumen (ECDSA)"}
            </span>
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Hasil Detached Signature */}
        {result && (
          <div className="mt-6 space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/40 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Tanda Tangan Digital Berhasil Dibuat
                  </h3>
                  <p className="text-xs text-slate-600">
                    Algoritma: <span className="font-mono">{result.algorithm}</span> | Waktu:{" "}
                    {new Date(result.timestamp).toLocaleString("id-ID")}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadSignature("sig.json")}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-indigo-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Unduh .sig.json</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadSignature("sig")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-gray-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Unduh .sig</span>
                </button>
              </div>
            </div>

            <pre className="max-h-56 overflow-auto rounded-lg border border-gray-200 bg-white p-3.5 font-mono text-[11px] leading-relaxed text-slate-800">
              {JSON.stringify(result, null, 2)}
            </pre>
          </div>
        )}
      </div>

      {/* Panel Inspeksi Langsung */}
      {localInspection && <CryptoInspectorPanel data={localInspection} compact />}
    </div>
  );
}
