"use client";

import React, { useState } from "react";
import {
  Play,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ShieldCheck,
  ShieldX,
} from "lucide-react";
import {
  computeSha256,
  extractPublicKeyCoordinates,
  generateEcdsaKeyPair,
  signDocument,
  verifyDocument,
} from "@/lib/crypto";
import { InspectionData } from "@/types/crypto";
import CryptoInspectorPanel from "./CryptoInspectorPanel";

interface SimulationTabProps {
  onInspectionUpdate: (data: InspectionData) => void;
}

type ScenarioId = 1 | 2 | 3;

const DEFAULT_DOC_TEXT =
  "KONTRAK KERJASAMA PENELITIAN DAN PENGEMBANGAN KRIPTOGRAFI SEMESTER 5 — NILAI HIBAH: Rp 50.000.000";

interface SimulationOutput {
  scenario: ScenarioId;
  isValid: boolean;
  originalText: string;
  verifiedText: string;
  originalHashHex: string;
  verifiedHashHex: string;
  rHex: string;
  sHex: string;
  signerUsed: string;
  verifierKeyUsed: string;
  explanation: string;
}

export default function SimulationTab({ onInspectionUpdate }: SimulationTabProps) {
  const [selectedScenario, setSelectedScenario] = useState<ScenarioId>(1);
  const [docText, setDocText] = useState(DEFAULT_DOC_TEXT);
  const [isRunning, setIsRunning] = useState(false);
  const [output, setOutput] = useState<SimulationOutput | null>(null);
  const [localInspection, setLocalInspection] = useState<InspectionData | null>(null);

  const scenarios: {
    id: ScenarioId;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 1,
      title: "Skenario 1: Normal (Valid)",
      subtitle: "Dokumen asli + kunci & signature tepat",
      icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
    },
    {
      id: 2,
      title: "Skenario 2: Manipulasi Dokumen",
      subtitle: "Ubah 1 karakter (Avalanche Effect)",
      icon: <AlertTriangle className="h-4 w-4 text-amber-600" />,
    },
    {
      id: 3,
      title: "Skenario 3: Kunci Salah / Palsu",
      subtitle: "Verifikasi dengan kunci publik orang lain",
      icon: <XCircle className="h-4 w-4 text-red-600" />,
    },
  ];

  const handleRunSimulation = async () => {
    setIsRunning(true);
    try {
      const encoder = new TextEncoder();
      const originalBuffer = encoder.encode(docText).buffer as ArrayBuffer;

      // 1. Bangkitkan pasangan kunci Alice (CSPRNG Web Crypto API)
      const aliceKeys = await generateEcdsaKeyPair();
      const originalHash = await computeSha256(originalBuffer);
      const signature = await signDocument(originalBuffer, aliceKeys.privateKey);

      let verifiedText = docText;
      let verifierPublicKey = aliceKeys.publicKey;
      let verifierKeyLabel = "Kunci Publik Alice (Q_Alice)";
      let explanation = "";

      if (selectedScenario === 1) {
        explanation =
          "Sistem menghitung ulang hash SHA-256 (e) dari dokumen asli dan memvalidasi kesamaan koordinat (v = r) dengan Kunci Publik Alice. Hasil bernilai TRUE — integritas dokumen dan sifat nirsangkal terjamin.";
      } else if (selectedScenario === 2) {
        // Ubah tepat 1 karakter (tambahkan 1 spasi / titik di akhir)
        verifiedText = `${docText} `;
        explanation =
          "Satu karakter spasi ditambahkan pada dokumen setelah ditandatangani. Perubahan 1 byte memicu Avalanche Effect yang mengubah hampir seluruh bit hash SHA-256 sehingga verifikasi ECDSA (v = r) gagal (FALSE).";
      } else {
        // Bangkitkan kunci milik pihak lain (Charlie)
        const charlieKeys = await generateEcdsaKeyPair();
        verifierPublicKey = charlieKeys.publicKey;
        verifierKeyLabel = "Kunci Publik Charlie (Q_Charlie — Salah)";
        explanation =
          "Meskipun dokumen utuh dan hash SHA-256 identik, verifikasi menggunakan Kunci Publik milik Charlie menghasilkan koordinat titik kurva yang berbeda (v ≠ r). Pemalsuan identitas berhasil terdeteksi.";
      }

      const verifiedBuffer = encoder.encode(verifiedText).buffer as ArrayBuffer;
      const [verifiedHash, isValid, usedCoords] = await Promise.all([
        computeSha256(verifiedBuffer),
        verifyDocument(verifiedBuffer, signature.rawBase64, verifierPublicKey),
        extractPublicKeyCoordinates(verifierPublicKey),
      ]);

      const simResult: SimulationOutput = {
        scenario: selectedScenario,
        isValid,
        originalText: docText,
        verifiedText,
        originalHashHex: originalHash.hex,
        verifiedHashHex: verifiedHash.hex,
        rHex: signature.rHex,
        sHex: signature.sHex,
        signerUsed: "Kunci Privat Alice (d_Alice)",
        verifierKeyUsed: verifierKeyLabel,
        explanation,
      };

      const inspection: InspectionData = {
        mode: "VERIFY",
        fileName: `simulasi_skenario_${selectedScenario}.txt`,
        sha256Hex: verifiedHash.hex,
        sha256Base64: verifiedHash.base64,
        rHex: signature.rHex,
        sHex: signature.sHex,
        rawSignatureBase64: signature.rawBase64,
        publicKeyCoordinates: usedCoords,
        timestamp: new Date().toISOString(),
        verificationStatus: isValid,
        signerLabel: verifierKeyLabel,
      };

      setOutput(simResult);
      setLocalInspection(inspection);
      onInspectionUpdate(inspection);
    } finally {
      setIsRunning(false);
    }
  };

  const handleReset = () => {
    setDocText(DEFAULT_DOC_TEXT);
    setOutput(null);
    setLocalInspection(null);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="border-b border-gray-100 pb-4">
          <h2 className="text-base font-semibold text-slate-900">
            Simulasi Skenario Pengujian Wajib (Demo)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Simulator instan menggunakan Web Crypto API asli untuk mendemonstrasikan 3 skenario
            pengujian kriptografi (Normal, Manipulasi Dokumen, dan Pemalsuan Identitas) secara
            langsung.
          </p>
        </div>

        {/* Pilihan 3 Skenario */}
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {scenarios.map((item) => {
            const isSelected = selectedScenario === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedScenario(item.id);
                  setOutput(null);
                }}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                  isSelected
                    ? "border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-500"
                    : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"
                }`}
              >
                <span className="mt-0.5 shrink-0">{item.icon}</span>
                <div>
                  <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{item.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Input Teks Dokumen Simulasi */}
        <div className="mt-5 space-y-2">
          <label htmlFor="sim-doc-text" className="block text-xs font-medium text-slate-700">
            Isi Dokumen Simulasi (Ditandatangani Alice):
          </label>
          <textarea
            id="sim-doc-text"
            rows={2}
            value={docText}
            onChange={(e) => setDocText(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white p-3 font-mono text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        {/* Tombol Jalankan & Reset */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRunSimulation}
            disabled={isRunning || !docText.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            <span>
              {isRunning
                ? "Menjalankan Kriptografi..."
                : `Jalankan Simulasi Skenario ${selectedScenario}`}
            </span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-gray-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {/* Output Hasil Simulasi */}
        {output && (
          <div className="mt-6 space-y-4">
            <div
              className={`rounded-xl border p-5 ${
                output.isValid
                  ? "border-emerald-300 bg-emerald-50/70 text-emerald-950"
                  : "border-red-300 bg-red-50/70 text-red-950"
              }`}
            >
              <div className="flex items-center gap-2.5">
                {output.isValid ? (
                  <ShieldCheck className="h-5 w-5 text-emerald-600" />
                ) : (
                  <ShieldX className="h-5 w-5 text-red-600" />
                )}
                <h3 className="text-sm font-bold">
                  {output.isValid
                    ? "Hasil: VALID — Dokumen Asli & Utuh"
                    : "Hasil: TIDAK VALID — Dokumen Dimodifikasi / Tanda Tangan Palsu"}
                </h3>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <div className="rounded-lg border border-black/10 bg-white p-3">
                  <p className="text-[11px] font-medium text-slate-500">
                    Hash SHA-256 Dokumen Asli (Saat Ditandatangani):
                  </p>
                  <p className="mt-1 break-all font-mono text-[11px] text-slate-900">
                    {output.originalHashHex}
                  </p>
                </div>
                <div className="rounded-lg border border-black/10 bg-white p-3">
                  <p className="text-[11px] font-medium text-slate-500">
                    Hash SHA-256 Saat Verifikasi ({output.verifierKeyUsed}):
                  </p>
                  <p className="mt-1 break-all font-mono text-[11px]">
                    {output.verifiedHashHex.split("").map((char, idx) => {
                      const isDiff = char !== output.originalHashHex[idx];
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

              <p className="mt-3 text-xs leading-relaxed opacity-90">{output.explanation}</p>
            </div>
          </div>
        )}
      </div>

      {/* Panel Inspeksi Langsung */}
      {localInspection && <CryptoInspectorPanel data={localInspection} compact />}
    </div>
  );
}
