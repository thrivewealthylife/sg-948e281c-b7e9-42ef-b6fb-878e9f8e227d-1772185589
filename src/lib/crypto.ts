export interface EncryptionEnvelope {
  alg: "AES-GCM";
  iv: string;
  salt: string;
  ciphertext: string;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function toBase64(bytes: Uint8Array): string {
  if (typeof window !== "undefined" && window.btoa) {
    let binary = "";
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }
  return Buffer.from(bytes).toString("base64");
}

function fromBase64(b64: string): Uint8Array {
  if (typeof window !== "undefined" && window.atob) {
    const binary = window.atob(b64);
    const len = binary.length;
    const buffer = new ArrayBuffer(len);
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
  // For Node.js environment - use a workaround to satisfy TypeScript
  // Create a new Uint8Array with standard ArrayBuffer to avoid ArrayBufferLike type issues
  const buffer = Buffer.from(b64, "base64");
  const arrayBuffer = new ArrayBuffer(buffer.length);
  const bytes = new Uint8Array(arrayBuffer);
  buffer.copy(bytes as any);
  return bytes;
}

async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey("raw", textEncoder.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  
  // @ts-ignore - Strict type checking in Next.js 15 complains about BufferSource compatibility despite runtime safety
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as any, iterations: 250000, hash: "SHA-256" },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptJSON(data: unknown, passphrase: string): Promise<EncryptionEnvelope> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const plaintext = textEncoder.encode(JSON.stringify(data));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext));
  return {
    alg: "AES-GCM",
    iv: toBase64(iv),
    salt: toBase64(salt),
    ciphertext: toBase64(ciphertext)
  };
}

export async function decryptJSON(envelope: any, passphrase: string): Promise<unknown> {
  if (!envelope || !envelope.iv || !envelope.salt || !envelope.ciphertext) {
    throw new Error("Invalid encrypted payload");
  }
  const iv = fromBase64(envelope.iv);
  const salt = fromBase64(envelope.salt);
  const key = await deriveKey(passphrase, salt);
  const ciphertext = fromBase64(envelope.ciphertext);
  
  // @ts-ignore - Strict type checking in Next.js 15 complains about BufferSource compatibility
  const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext as any);
  const decoded = textDecoder.decode(new Uint8Array(plaintext));
  return JSON.parse(decoded);
}
