import React, { useState, useCallback } from "react";
import { Copy, RefreshCw, Check } from "lucide-react";
import { generatePassword, checkStrength } from "../utils/passwordGenerator";

export default function PasswordGenerator({ onUse }) {
  const [options, setOptions] = useState({
    length: 16,
    includeUpper: true,
    includeLower: true,
    includeDigits: true,
    includeSymbols: true,
  });
  const [password, setPassword] = useState(() => generatePassword({ length: 16 }));
  const [copied, setCopied] = useState(false);

  const regenerate = useCallback(() => {
    setPassword(generatePassword(options));
  }, [options]);

  const strength = checkStrength(password);

  function handleCopy() {
    navigator.clipboard.writeText(password);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function toggle(key) {
    setOptions((prev) => {
      const updated = { ...prev, [key]: !prev[key] };
      setPassword(generatePassword(updated));
      return updated;
    });
  }

  function setLength(val) {
    const updated = { ...options, length: Number(val) };
    setOptions(updated);
    setPassword(generatePassword(updated));
  }

  return (
    <div className="generator-panel">
      <h3>Password Generator</h3>

      <div className="generated-password">
        <code>{password}</code>
        <div className="gen-actions">
          <button className="icon-btn" onClick={handleCopy} title="Copy">
            {copied ? <Check size={16} color="#10b981" /> : <Copy size={16} />}
          </button>
          <button className="icon-btn" onClick={regenerate} title="Regenerate">
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      <div className="strength-bar">
        <div
          className="strength-fill"
          style={{ width: `${strength.value}%`, background: strength.color }}
        />
      </div>
      <span className="strength-label" style={{ color: strength.color }}>
        {strength.label}
      </span>

      <div className="gen-options">
        <div className="gen-option-row">
          <label>Length: {options.length}</label>
          <input
            type="range"
            min={6}
            max={64}
            value={options.length}
            onChange={(e) => setLength(e.target.value)}
          />
        </div>

        {[
          ["includeUpper", "Uppercase (A-Z)"],
          ["includeLower", "Lowercase (a-z)"],
          ["includeDigits", "Numbers (0-9)"],
          ["includeSymbols", "Symbols (!@#...)"],
        ].map(([key, label]) => (
          <label key={key} className="checkbox-row">
            <input
              type="checkbox"
              checked={options[key]}
              onChange={() => toggle(key)}
            />
            {label}
          </label>
        ))}
      </div>

      {onUse && (
        <button className="btn-primary" onClick={() => onUse(password)}>
          Use This Password
        </button>
      )}
    </div>
  );
}
