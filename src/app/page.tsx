"use client";

import React, { useEffect, useState } from "react";
import {
  KeyRound,
  PenTool,
  ShieldCheck,
  Play,
  Cpu,
  BookOpen,
  Lock,
  PanelLeftOpen,
  PanelLeftClose,
} from "lucide-react";
import KeyManagerTab from "@/components/KeyManagerTab";
import SignDocumentTab from "@/components/SignDocumentTab";
import VerifyDocumentTab from "@/components/VerifyDocumentTab";
import SimulationTab from "@/components/SimulationTab";
import CryptoInspectorPanel from "@/components/CryptoInspectorPanel";
import TheoryTab from "@/components/TheoryTab";
import {
  getPublicKeyDirectory,
  removePublicKeyFromDirectory,
  savePublicKeyToDirectory,
} from "@/lib/directory";
import { InspectionData, PublicKeyEntry } from "@/types/crypto";

type TabId = "keys" | "sign" | "verify" | "simulation" | "inspector" | "theory";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<TabId>("keys");
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);
  const [directory, setDirectory] = useState<PublicKeyEntry[]>([]);
  const [latestInspection, setLatestInspection] = useState<InspectionData | null>(null);

  useEffect(() => {
    setDirectory(getPublicKeyDirectory());
  }, []);

  const handlePublishKey = (entry: PublicKeyEntry) => {
    const updated = savePublicKeyToDirectory(entry);
    setDirectory(updated);
  };

  const handleDeleteKey = (id: string) => {
    const updated = removePublicKeyFromDirectory(id);
    setDirectory(updated);
  };

  const navItems: { id: TabId; label: string; subtitle: string; icon: React.ReactNode }[] = [
    {
      id: "keys",
      label: "Manajemen Kunci",
      subtitle: "Generator P-256 & Direktori",
      icon: <KeyRound className="h-5 w-5" />,
    },
    {
      id: "sign",
      label: "Penandatanganan",
      subtitle: "Sisi Alice (Signing)",
      icon: <PenTool className="h-5 w-5" />,
    },
    {
      id: "verify",
      label: "Verifikasi Dokumen",
      subtitle: "Sisi Bob (Verification)",
      icon: <ShieldCheck className="h-5 w-5" />,
    },
    {
      id: "simulation",
      label: "Simulasi Pengujian",
      subtitle: "3 Skenario Wajib (Demo)",
      icon: <Play className="h-5 w-5" />,
    },
    {
      id: "inspector",
      label: "Panel Inspeksi",
      subtitle: "Digest, (r, s) & Q(x, y)",
      icon: <Cpu className="h-5 w-5" />,
    },
    {
      id: "theory",
      label: "Edukasi & Teori",
      subtitle: "Rumus & Parameter P-256",
      icon: <BookOpen className="h-5 w-5" />,
    },
  ];

  const activeNav = navItems.find((item) => item.id === activeTab) || navItems[0];

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar Kiri (Muted Indigo Gelap #1e1b4b + Aksen Indigo #4f46e5) */}
      <aside
        aria-label="Navigasi Modul Kriptografi"
        className={`sticky top-0 z-30 flex h-screen shrink-0 flex-col border-r border-indigo-950 bg-[#1e1b4b] text-indigo-100 transition-all duration-200 ${
          isSidebarExpanded ? "w-64" : "w-16"
        }`}
      >
        {/* Brand Block */}
        <div className="flex h-16 items-center justify-center border-b border-indigo-900/80 px-3">
          {isSidebarExpanded ? (
            <div className="flex w-full items-center gap-3 px-1">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
                <Lock className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold tracking-wider uppercase text-white">
                  ECDSA SIGN
                </p>
                <p className="truncate font-mono text-[10px] text-indigo-300/80">
                  SHA-256 · NIST P-256
                </p>
              </div>
            </div>
          ) : (
            <span
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white"
              title="ECDSA SIGN"
            >
              <Lock className="h-4 w-4" />
            </span>
          )}
        </div>

        {/* Daftar Menu Vertikal */}
        <nav className="flex flex-1 flex-col gap-1.5 overflow-y-auto p-2.5">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                title={!isSidebarExpanded ? `${item.label} — ${item.subtitle}` : undefined}
                className={`group relative flex items-center rounded-lg transition ${
                  isSidebarExpanded
                    ? "gap-3 px-3 py-2.5 text-left"
                    : "mx-auto h-11 w-11 justify-center"
                } ${
                  isActive
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-indigo-200/75 hover:bg-indigo-900/60 hover:text-white"
                }`}
              >
                <span className="shrink-0">{item.icon}</span>

                {isSidebarExpanded ? (
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold">{item.label}</div>
                    <div
                      className={`truncate text-[10px] ${
                        isActive ? "text-indigo-100" : "text-indigo-300/60 group-hover:text-indigo-200"
                      }`}
                    >
                      {item.subtitle}
                    </div>
                  </div>
                ) : (
                  <span className="pointer-events-none absolute left-14 z-50 whitespace-nowrap rounded-lg border border-indigo-800 bg-[#1e1b4b] px-3 py-1.5 text-left opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100">
                    <span className="block text-xs font-semibold text-white">{item.label}</span>
                    <span className="block text-[10px] text-indigo-300">{item.subtitle}</span>
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Tombol Toggle Lebar Sidebar */}
        <div className="border-t border-indigo-900/80 p-2.5">
          <button
            type="button"
            onClick={() => setIsSidebarExpanded((prev) => !prev)}
            title={isSidebarExpanded ? "Ringkas Menu" : "Perluas Menu"}
            className={`flex items-center rounded-lg text-indigo-200/75 transition hover:bg-indigo-900/60 hover:text-white ${
              isSidebarExpanded
                ? "w-full gap-2.5 px-3 py-2 text-xs font-medium"
                : "mx-auto h-10 w-10 justify-center"
            }`}
          >
            {isSidebarExpanded ? (
              <>
                <PanelLeftClose className="h-4 w-4 shrink-0" />
                <span>Ringkas Menu</span>
              </>
            ) : (
              <PanelLeftOpen className="h-4 w-4 shrink-0" />
            )}
          </button>
          {isSidebarExpanded && (
            <p className="mt-2 px-3 font-mono text-[10px] text-indigo-300/60">
              v1.3.0 · Akademik & Teknis
            </p>
          )}
        </div>
      </aside>

      {/* Area Konten Utama */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header Atas */}
        <header className="sticky top-0 z-20 border-b border-gray-200 bg-white/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
            <div>
              <h1 className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
                Tanda Tangan Digital
              </h1>
              <p className="mt-0.5 text-xs text-slate-500">
                Modul Aktif:{" "}
                <span className="font-semibold text-indigo-600">{activeNav.label}</span> —{" "}
                {activeNav.subtitle}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-mono text-indigo-700">
                Client-Side Only
              </span>
              <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-mono text-indigo-700">
                Web Crypto API
              </span>
              <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-mono text-indigo-700">
                NIST P-256 (secp256r1)
              </span>
            </div>
          </div>
        </header>

        {/* Isi Modul Aktif */}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6">
          {activeTab === "keys" && (
            <KeyManagerTab
              directory={directory}
              onPublishKey={handlePublishKey}
              onDeleteKey={handleDeleteKey}
            />
          )}

          {activeTab === "sign" && (
            <SignDocumentTab onInspectionUpdate={setLatestInspection} />
          )}

          {activeTab === "verify" && (
            <VerifyDocumentTab
              directory={directory}
              onInspectionUpdate={setLatestInspection}
            />
          )}

          {activeTab === "simulation" && (
            <SimulationTab onInspectionUpdate={setLatestInspection} />
          )}

          {activeTab === "inspector" && (
            <CryptoInspectorPanel data={latestInspection} />
          )}

          {activeTab === "theory" && <TheoryTab />}
        </main>

        {/* Footer */}
        <footer className="mt-8 border-t border-gray-200 bg-white py-4">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 text-[11px] text-slate-500 sm:px-6">
            <span>
              Tanda Tangan Digital — Autentikasi, Integritas Data & Nirsangkal (SHA-256 + ECDSA)
            </span>
            <span className="font-mono">Kunci Privat (d) tidak pernah meninggalkan browser</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
