// Minimal RFC 6238 TOTP implementation using only Node's built-in
// crypto module - no external dependency needed. Compatible with
// Google Authenticator, Authy, 1Password, etc.
import crypto from "node:crypto";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function generateSecret(byteLength = 20) {
  return base32Encode(crypto.randomBytes(byteLength));
}

function base32Encode(buffer) {
  let bits = 0;
  let value = 0;
  let output = "";
  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return output;
}

function base32Decode(base32) {
  const clean = base32.replace(/=+$/, "").toUpperCase().replace(/\s+/g, "");
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const char of clean) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function hotp(secretBuffer, counter) {
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac("sha1", secretBuffer).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0xf;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return (code % 1_000_000).toString().padStart(6, "0");
}

export function generateTotp(base32Secret, step = 30, timestamp = Date.now()) {
  const counter = Math.floor(timestamp / 1000 / step);
  return hotp(base32Decode(base32Secret), counter);
}

// Allows +-1 step (30s) of clock drift, same as most authenticator apps.
export function verifyTotp(base32Secret, token, step = 30, window = 1) {
  if (!token || !/^\d{6}$/.test(String(token))) return false;
  const now = Date.now();
  for (let w = -window; w <= window; w++) {
    if (generateTotp(base32Secret, step, now + w * step * 1000) === String(token)) return true;
  }
  return false;
}

export function buildOtpAuthUrl(secret, accountName, issuer) {
  const label = encodeURIComponent(`${issuer}:${accountName}`);
  const params = new URLSearchParams({ secret, issuer, algorithm: "SHA1", digits: "6", period: "30" });
  return `otpauth://totp/${label}?${params.toString()}`;
}
