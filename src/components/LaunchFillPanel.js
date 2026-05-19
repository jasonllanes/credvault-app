import React, { useState, useEffect, useCallback } from "react";
import {
  Copy, Check, X, ExternalLink, User, Lock,
  ChevronRight, AlertTriangle, ShieldAlert, ClipboardX,
} from "lucide-react";

// "prompt" | "granted" | "denied" | "unavailable"
async function queryClipboardPermission() {
  if (!navigator.clipboard) return "unavailable";
  if (!navigator.permissions) return "granted"; // assume OK, will fail on write if not
  try {
    const result = await navigator.permissions.query({ name: "clipboard-write" });
    return result.state; // "granted" | "denied" | "prompt"
  } catch {
    // Some browsers don't support querying clipboard-write; attempt will reveal the truth
    return "prompt";
  }
}

async function writeToClipboard(text) {
  if (!navigator.clipboard) throw new Error("unavailable");
  await navigator.clipboard.writeText(text);
}

export default function LaunchFillPanel({ item, onClose }) {
  const [step, setStep] = useState(1);
  const [copiedField, setCopiedField] = useState(null);
  // "idle" | "checking" | "granted" | "denied" | "unavailable" | "error"
  const [clipboardStatus, setClipboardStatus] = useState("checking");
  const [clipboardError, setClipboardError] = useState("");

  const username = item.fields?.username || item.fields?.email || "";
  const password = item.fields?.password || item.fields?.secretValue || item.fields?.apiKey || "";
  const url = item.fields?.url || "";

  const attemptCopy = useCallback(async (field, value) => {
    setClipboardError("");
    try {
      await writeToClipboard(value);
      setClipboardStatus("granted");
      setCopiedField(field);
      if (field === "username") setStep(2);
      if (field === "password") setStep(3);
    } catch (err) {
      const isDenied =
        err.name === "NotAllowedError" || err.message === "unavailable";
      setClipboardStatus(isDenied ? "denied" : "error");
      setClipboardError(
        isDenied
          ? 'Clipboard access was denied. Please click "Allow" when your browser asks, or enable it in browser settings.'
          : `Could not copy: ${err.message}`
      );
    }
  }, []);

  // On mount: check permission, then auto-copy username
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const status = await queryClipboardPermission();
      if (cancelled) return;

      if (status === "unavailable") {
        setClipboardStatus("unavailable");
        setClipboardError("Your browser does not support clipboard access. Please copy credentials manually.");
        return;
      }

      if (status === "denied") {
        setClipboardStatus("denied");
        setClipboardError('Clipboard permission is blocked. Go to browser settings → Site Settings → Clipboard and set it to "Allow".');
        return;
      }

      // "granted" or "prompt" — attempt the write (will trigger browser prompt if needed)
      setClipboardStatus("checking");
      if (username) {
        await attemptCopy("username", username);
      } else {
        setClipboardStatus("granted");
      }
    })();
    return () => { cancelled = true; };
  }, [username, attemptCopy]);

  function openUrl() {
    let target = url;
    if (!/^https?:\/\//.test(target)) target = "https://" + target;
    window.open(target, "_blank", "noopener,noreferrer");
  }

  const clipboardBlocked = clipboardStatus === "denied" || clipboardStatus === "unavailable";

  return (
    <div className="launch-panel">
      <div className="launch-panel-header">
        <div className="launch-panel-title">
          <ExternalLink size={16} />
          <span>Launch &amp; Fill — <strong>{item.name}</strong></span>
        </div>
        <button className="icon-btn small" onClick={onClose}>
          <X size={16} />
        </button>
      </div>

      {/* Clipboard permission banner */}
      {clipboardStatus === "checking" && (
        <div className="clipboard-notice clipboard-notice--info">
          <AlertTriangle size={15} />
          <span>Checking clipboard permission…</span>
        </div>
      )}

      {clipboardStatus === "denied" && (
        <div className="clipboard-notice clipboard-notice--denied">
          <ShieldAlert size={15} />
          <div>
            <strong>Clipboard access blocked</strong>
            <p>{clipboardError}</p>
            <ol className="permission-steps">
              <li>Click the <strong>lock icon</strong> in your browser's address bar.</li>
              <li>Find <strong>Clipboard</strong> and set it to <strong>Allow</strong>.</li>
              <li>Reload the page and try again.</li>
            </ol>
          </div>
        </div>
      )}

      {clipboardStatus === "unavailable" && (
        <div className="clipboard-notice clipboard-notice--denied">
          <ClipboardX size={15} />
          <div>
            <strong>Clipboard not supported</strong>
            <p>{clipboardError}</p>
          </div>
        </div>
      )}

      {clipboardStatus === "error" && (
        <div className="clipboard-notice clipboard-notice--warn">
          <AlertTriangle size={15} />
          <span>{clipboardError}</span>
        </div>
      )}

      {/* Steps */}
      <div className="launch-steps">
        {/* Step 1 */}
        <div className={`launch-step ${step >= 1 ? "active" : ""} ${step > 1 ? "done" : ""}`}>
          <div className="step-number">{step > 1 ? <Check size={14} /> : "1"}</div>
          <div className="step-content">
            <div className="step-label">Paste username on the site</div>
            {username ? (
              <div className="step-field">
                <User size={14} />
                <span className="step-value">{username}</span>
                <button
                  className={`step-copy-btn ${copiedField === "username" ? "copied" : ""}`}
                  onClick={() => attemptCopy("username", username)}
                  disabled={clipboardBlocked}
                  title={clipboardBlocked ? "Clipboard permission required" : "Copy username"}
                >
                  {copiedField === "username" ? <Check size={13} /> : <Copy size={13} />}
                  {copiedField === "username" ? "Copied!" : "Copy"}
                </button>
              </div>
            ) : (
              <span className="step-empty">No username stored</span>
            )}
          </div>
        </div>

        <ChevronRight size={14} className="step-arrow" />

        {/* Step 2 */}
        <div className={`launch-step ${step >= 2 ? "active" : ""} ${step > 2 ? "done" : ""}`}>
          <div className="step-number">{step > 2 ? <Check size={14} /> : "2"}</div>
          <div className="step-content">
            <div className="step-label">Copy &amp; paste password</div>
            {password ? (
              <div className="step-field">
                <Lock size={14} />
                <span className="step-value">••••••••</span>
                <button
                  className={`step-copy-btn ${copiedField === "password" ? "copied" : ""}`}
                  onClick={() => attemptCopy("password", password)}
                  disabled={clipboardBlocked}
                  title={clipboardBlocked ? "Clipboard permission required" : "Copy password"}
                >
                  {copiedField === "password" ? <Check size={13} /> : <Copy size={13} />}
                  {copiedField === "password" ? "Copied!" : "Copy"}
                </button>
              </div>
            ) : (
              <span className="step-empty">No password stored</span>
            )}
          </div>
        </div>

        <ChevronRight size={14} className="step-arrow" />

        {/* Step 3 */}
        <div className={`launch-step ${step >= 3 ? "active done" : ""}`}>
          <div className="step-number">{step >= 3 ? <Check size={14} /> : "3"}</div>
          <div className="step-content">
            <div className="step-label">Sign in</div>
          </div>
        </div>
      </div>

      <div className="launch-panel-footer">
        <button className="btn-primary launch-open-btn" onClick={openUrl}>
          <ExternalLink size={15} />
          Open {url || "URL"}
        </button>
        {clipboardStatus === "granted" && !clipboardBlocked && (
          <span className="launch-hint">
            {copiedField === "username"
              ? "Username copied — paste it, then copy the password"
              : copiedField === "password"
              ? "Password copied — paste it and sign in!"
              : "Click Copy on any field above"}
          </span>
        )}
      </div>
    </div>
  );
}
