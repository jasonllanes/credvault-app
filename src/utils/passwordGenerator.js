const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER = "abcdefghijklmnopqrstuvwxyz";
const DIGITS = "0123456789";
const SYMBOLS = "!@#$%^&*()_+-=[]{}|;:,.<>?";

export function generatePassword({
  length = 16,
  includeUpper = true,
  includeLower = true,
  includeDigits = true,
  includeSymbols = true,
} = {}) {
  let charset = "";
  let guaranteed = [];

  if (includeUpper) { charset += UPPER; guaranteed.push(UPPER[Math.floor(Math.random() * UPPER.length)]); }
  if (includeLower) { charset += LOWER; guaranteed.push(LOWER[Math.floor(Math.random() * LOWER.length)]); }
  if (includeDigits) { charset += DIGITS; guaranteed.push(DIGITS[Math.floor(Math.random() * DIGITS.length)]); }
  if (includeSymbols) { charset += SYMBOLS; guaranteed.push(SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]); }

  if (!charset) charset = LOWER + DIGITS;

  const remaining = Array.from(
    { length: Math.max(0, length - guaranteed.length) },
    () => charset[Math.floor(Math.random() * charset.length)]
  );

  const all = [...guaranteed, ...remaining];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }

  return all.join("").slice(0, length);
}

export function generateUsername(prefix = "user") {
  const suffixes = ["_pro", "_mx", "_dev", "_ace", "_x"];
  const num = Math.floor(Math.random() * 9000) + 1000;
  const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
  return `${prefix}${num}${suffix}`;
}

export function checkStrength(password) {
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (password.length >= 16) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 2) return { label: "Weak", color: "#ef4444", value: 25 };
  if (score <= 4) return { label: "Fair", color: "#f59e0b", value: 50 };
  if (score <= 5) return { label: "Good", color: "#3b82f6", value: 75 };
  return { label: "Strong", color: "#10b981", value: 100 };
}
