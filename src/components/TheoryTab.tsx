"use client";

import React from "react";
import { BookOpen, ShieldAlert, Cpu, KeyRound, CheckCircle2 } from "lucide-react";

export default function TheoryTab() {
  return (
    <div className="space-y-6">
      {/* Parameter Kurva NIST P-256 */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2.5 border-b border-gray-100 pb-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <BookOpen className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Dasar Teori & Pembuktian Matematis (SHA-256 + ECDSA)
            </h2>
            <p className="text-xs text-slate-500">
              Referensi arsitektur kurva eliptik NIST P-256 (secp256r1) dan mekanisme verifikasi
              tanpa analogi enkripsi/dekripsi.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4">
            <p className="text-xs font-semibold text-indigo-700">1. Persamaan Kurva NIST P-256</p>
            <p className="mt-2 font-mono text-xs text-slate-900">
              y² ≡ x³ - 3x + b (mod p)
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
              Beroperasi pada lapangan hingga (<em>finite field</em>) prima dengan ukuran 256-bit:{" "}
              <span className="font-mono text-slate-800">p = 2²⁵⁶ - 2²²⁴ + 2¹⁹² + 2⁹⁶ - 1</span>.
              Titik generator <strong>G</strong> memiliki orde prima <strong>n</strong>.
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4">
            <p className="text-xs font-semibold text-indigo-700">2. Proses ECDSA Signing (Alice)</p>
            <ul className="mt-2 space-y-1 font-mono text-[11px] text-slate-800">
              <li>e = SHA-256(Dokumen)</li>
              <li>k ← CSPRNG ∈ [1, n-1]</li>
              <li>R = k · G = (x₁, y₁)</li>
              <li>r = x₁ mod n</li>
              <li>s = k⁻¹(e + r · d) mod n</li>
            </ul>
            <p className="mt-2 text-[11px] text-slate-600">
              Keluaran adalah pasangan <strong>(r, s)</strong> sepanjang 64-byte (format IEEE P1363).
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4">
            <p className="text-xs font-semibold text-indigo-700">
              3. Proses ECDSA Verification (Bob)
            </p>
            <ul className="mt-2 space-y-1 font-mono text-[11px] text-slate-800">
              <li>e = SHA-256(Dokumen_Diterima)</li>
              <li>w = s⁻¹ mod n</li>
              <li>u₁ = e · w mod n, u₂ = r · w mod n</li>
              <li>P = u₁ · G + u₂ · Q = (x₂, y₂)</li>
              <li>v = x₂ mod n → Valid jika v == r</li>
            </ul>
            <p className="mt-2 text-[11px] text-slate-600">
              Verifikasi membandingkan kesamaan koordinat titik kurva, bukan mendekripsi tanda tangan.
            </p>
          </div>
        </div>
      </div>

      {/* Pilar Keamanan & Analisis Nonce */}
      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <CheckCircle2 className="h-4 w-4 text-indigo-600" />
            <h3>3 Properti Keamanan yang Dipenuhi</h3>
          </div>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-600">
            <li>
              <strong className="text-slate-900">Autentikasi (Authentication):</strong> Hanya
              pemilik Kunci Privat (<em>d</em>) yang dapat menghasilkan pasangan (<em>r, s</em>) yang
              lolos verifikasi terhadap Kunci Publik (<em>Q = d · G</em>).
            </li>
            <li>
              <strong className="text-slate-900">Integritas Data (Integrity):</strong> Perubahan 1
              bit atau 1 spasi pada dokumen akan mengubah digest SHA-256 secara drastis (
              <em>avalanche effect</em>), sehingga nilai <em>v ≠ r</em>.
            </li>
            <li>
              <strong className="text-slate-900">Nirsangkal (Non-Repudiation):</strong> Karena
              Kunci Privat hanya berada di perangkat penandatangan, Alice tidak dapat menyangkal
              bahwa ia yang menandatangani dokumen tersebut.
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <ShieldAlert className="h-4 w-4 text-amber-600" />
            <h3>Analisis Keamanan Nonce (k) & Client-Side</h3>
          </div>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-600">
            <li>
              <strong className="text-slate-900">Bahaya Reuse Nonce (k):</strong> Jika nilai acak{" "}
              <em>k</em> yang sama digunakan ulang pada dua dokumen berbeda, penyerang dapat
              menghitung langsung Kunci Privat <em>d</em> secara aljabar dari{" "}
              <span className="font-mono text-slate-800">(r, s₁)</span> dan{" "}
              <span className="font-mono text-slate-800">(r, s₂)</span>.
            </li>
            <li>
              <strong className="text-slate-900">CSPRNG Web Crypto API:</strong> Sistem ini melarang{" "}
              <span className="font-mono">Math.random()</span> dan sepenuhnya mengandalkan CSPRNG
              kriptografis internal browser pada <span className="font-mono">window.crypto.subtle</span>.
            </li>
            <li>
              <strong className="text-slate-900">Zero-Trust Backend:</strong> Seluruh komputasi
              hashing dan penandatanganan berjalan di memori browser; Kunci Privat tidak pernah
              melintasi jaringan.
            </li>
          </ul>
        </div>
      </div>

      {/* Format Standar */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Cpu className="h-4 w-4 text-indigo-600" />
          <h3>Standar Format Data yang Digunakan</h3>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3 text-xs">
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
            <p className="font-semibold text-slate-900">PKCS#8 & SPKI (PEM)</p>
            <p className="mt-1 text-slate-600">
              Format standar berbasis Base64 untuk ekspor/impor Kunci Privat (PKCS#8) dan Kunci
              Publik (SPKI) lintas platform.
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
            <p className="font-semibold text-slate-900">JSON Web Key (JWK)</p>
            <p className="mt-1 text-slate-600">
              Representasi JSON standar (RFC 7517) yang memudahkan inspeksi koordinat{" "}
              <span className="font-mono">x</span>, <span className="font-mono">y</span>, dan skalar{" "}
              <span className="font-mono">d</span>.
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
            <p className="font-semibold text-slate-900">IEEE P1363 (r || s)</p>
            <p className="mt-1 text-slate-600">
              Format mentah 64-byte keluaran Web Crypto ECDSA P-256: 32 byte pertama adalah{" "}
              <span className="font-mono">r</span> dan 32 byte berikutnya adalah{" "}
              <span className="font-mono">s</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
