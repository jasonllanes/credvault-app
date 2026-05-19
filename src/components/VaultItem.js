import React, { useState } from "react";
import { Copy, ExternalLink, Eye, EyeOff, Check, Trash2, Edit2 } from "lucide-react";
import { db } from "../firebase";
import { doc, deleteDoc } from "firebase/firestore";
import LaunchFillPanel from "./LaunchFillPanel";

const TYPE_ICONS = { account: "👤", credential: "🔑", secret: "🔒" };

const FIELD_LABELS = {
  url: "URL",
  username: "Username",
  email: "Email",
  password: "Password",
  apiKey: "API Key",
  secretValue: "Secret Value",
  label: "Label",
  notes: "Notes",
};

const SECRET_FIELDS = ["password", "apiKey", "secretValue"];

function CopyButton({ value }) {
  const [copied, setCopied] = useState(false);
  function handle() {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button className="icon-btn small" onClick={handle} title="Copy">
      {copied ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
    </button>
  );
}

export default function VaultItem({ item, onDeleted, onEdit }) {
  const [expanded, setExpanded] = useState(false);
  const [revealed, setRevealed] = useState({});
  const [deleting, setDeleting] = useState(false);
  const [showLaunch, setShowLaunch] = useState(false);

  function toggleReveal(key) {
    setRevealed((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    setDeleting(true);
    try {
      await deleteDoc(doc(db, "vaultItems", item.id));
      onDeleted();
    } catch {
      setDeleting(false);
    }
  }

  function handleLaunch(e) {
    e.stopPropagation();
    setShowLaunch(true);
    setExpanded(true);
  }

  const hasUrl = Boolean(item.fields?.url);

  return (
    <div className={`vault-item ${expanded ? "expanded" : ""}`}>
      <div className="vault-item-header" onClick={() => setExpanded(!expanded)}>
        <div className="item-title">
          <span className="item-icon">{TYPE_ICONS[item.type] || "📄"}</span>
          <div>
            <strong>{item.name}</strong>
            <span className="item-type-badge">{item.type}</span>
          </div>
        </div>
        <div className="item-actions" onClick={(e) => e.stopPropagation()}>
          {hasUrl && (
            <button
              className="icon-btn small launch-btn"
              onClick={handleLaunch}
              title="Launch & Fill"
            >
              <ExternalLink size={16} />
            </button>
          )}
          <button className="icon-btn small" onClick={() => onEdit(item)} title="Edit">
            <Edit2 size={16} />
          </button>
          <button
            className="icon-btn small danger"
            onClick={handleDelete}
            disabled={deleting}
            title="Delete"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="vault-item-body">
          {showLaunch && (
            <LaunchFillPanel
              item={item}
              onClose={() => setShowLaunch(false)}
            />
          )}

          {Object.entries(item.fields || {}).map(([key, val]) => {
            if (!val) return null;
            const isSecret = SECRET_FIELDS.includes(key);
            const shown = revealed[key];
            return (
              <div className="field-row" key={key}>
                <span className="field-label">{FIELD_LABELS[key] || key}</span>
                <div className="field-value">
                  <span className="field-text">
                    {isSecret && !shown ? "••••••••" : val}
                  </span>
                  <div className="field-btns">
                    {isSecret && (
                      <button
                        className="icon-btn small"
                        onClick={() => toggleReveal(key)}
                        title={shown ? "Hide" : "Show"}
                      >
                        {shown ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    )}
                    <CopyButton value={val} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
