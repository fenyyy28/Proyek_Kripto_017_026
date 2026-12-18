# Tanda Tangan Digital (SHA-256 + ECDSA)

Implementasi mekanisme **autentikasi**, **integritas data**, dan **sifat nirsangkal (*non-repudiation*)** pada dokumen digital menggunakan **SHA-256** dan **ECDSA (NIST P-256 / `secp256r1`)** sepenuhnya di sisi klien (*client-side*) melalui **Web Crypto API**.

## Modul Fungsional

1. **Manajemen Kunci**: Pembangkitan pasangan kunci ECDSA NIST P-256 (format PEM & JWK) dan Direktori Kunci Publik lokal (`localStorage`).
2. **Penandatanganan (Sisi Alice)**: Unggah dokumen, muat Kunci Privat (`.pem`/`.jwk`), hitung SHA-256 & ECDSA Signing di browser, unduh *detached signature* (`.sig.json` / `.sig`).
3. **Verifikasi Dokumen (Sisi Bob)**: Verifikasi dokumen dengan berkas tanda tangan dan Kunci Publik, lengkap dengan perbandingan hash SHA-256 (*avalanche effect*).
4. **Simulasi Pengujian (3 Skenario Wajib)**: Simulator instan berbasis Web Crypto API asli untuk mendemonstrasikan Skenario Normal, Manipulasi Dokumen, dan Pemalsuan Identitas.
5. **Panel Inspeksi Kriptografi**: Tampilan transparan nilai Hexadecimal & Base64 dari Message Digest SHA-256, komponen `(r, s)` hasil pemisahan IEEE P1363 64-byte, dan koordinat Kunci Publik `Q(x, y)`.
6. **Edukasi & Teori**: Referensi matematis kurva NIST P-256, persamaan ECDSA Signing & Verification, keamanan nonce (`k`), dan efek longsoran (*avalanche effect*).

## Instalasi & Menjalankan

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser Anda.
