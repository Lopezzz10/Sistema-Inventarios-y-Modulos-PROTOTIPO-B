// NUEVO ARCHIVO: hash de contraseñas con Web Crypto (PBKDF2-SHA256, RNF-01).
// Limitación: un hash en el navegador no protege frente a quien tenga acceso al dispositivo.
// La versión correcta valida y guarda el hash en un servidor.

export interface PasswordRecord {
  salt: string; // base64, sal aleatoria de 16 bytes por usuario
  iterations: number;
  hash: string; // base64, 256 bits
}

export const PBKDF2_ITERATIONS = 310_000; // recomendación OWASP para PBKDF2-SHA256 (mínimo del encargo: 100 000)

const encoder = new TextEncoder();

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text);
  const out = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

// CAMBIO: sin contexto seguro (HTTP fuera de localhost) crypto.subtle no existe; se avisa con un mensaje claro.
const NO_SECURE_CONTEXT =
  "Este navegador no permite guardar contraseñas en esta dirección. Abre EQSOFT con HTTPS o desde localhost.";

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array> {
  if (!globalThis.crypto?.subtle) throw new Error(NO_SECURE_CONTEXT); // CAMBIO
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, key, 256);
  return new Uint8Array(bits);
}

// CAMBIO: identificador de respaldo para contextos no seguros, donde randomUUID no existe.
export function newId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export async function hashPassword(password: string, iterations = PBKDF2_ITERATIONS): Promise<PasswordRecord> {
  const salt: Uint8Array<ArrayBuffer> = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(password, salt, iterations);
  return { salt: toBase64(salt), iterations, hash: toBase64(hash) };
}

// Comparación en tiempo constante para no revelar en qué byte falla.
export async function verifyPassword(password: string, record: PasswordRecord): Promise<boolean> {
  const actual = await derive(password, fromBase64(record.salt), record.iterations);
  const expected = fromBase64(record.hash);
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual[i]! ^ expected[i]!;
  return diff === 0;
}
