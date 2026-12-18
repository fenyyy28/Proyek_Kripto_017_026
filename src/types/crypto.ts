export interface PublicKeyCoordinates {
  xHex: string;
  yHex: string;
  xBase64Url: string;
  yBase64Url: string;
}

export interface PublicKeyEntry {
  id: string;
  label: string;
  pem: string;
  jwk: JsonWebKey;
  coordinates: PublicKeyCoordinates;
  createdAt: string;
}

export interface DetachedSignature {
  algorithm: "ECDSA-P256-SHA256";
  signature: {
    r: string;
    s: string;
    rawBase64: string;
  };
  timestamp: string;
  signer: {
    label: string;
    publicKeyPem: string;
    coordinates: PublicKeyCoordinates;
  };
  fileName: string;
  fileHash: string;
}

export interface InspectionData {
  mode: "SIGN" | "VERIFY";
  fileName: string;
  sha256Hex: string;
  sha256Base64: string;
  rHex: string;
  sHex: string;
  rawSignatureBase64: string;
  publicKeyCoordinates: PublicKeyCoordinates;
  timestamp: string;
  verificationStatus?: boolean;
  signerLabel?: string;
}
