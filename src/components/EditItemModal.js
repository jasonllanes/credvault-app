import React, { useState } from "react";
import { X, Wand2 } from "lucide-react";
import { db } from "../firebase";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import PasswordGenerator from "./PasswordGenerator";

const FIELDS_BY_TYPE = {
  account: ["url", "username", "email", "password", "notes"],
  credential: ["url", "username", "password", "apiKey", "notes"],
  secret: ["label", "secretValue", "notes"],
};

const FIELD_LABELS = {
  url: "URL / Website",
  username: "Username",
  email: "Email",
  password: "Password",
  apiKey: "API Key",
  secretValue: "Secret Value",
  label: "Label",
  notes: "Notes",
};

const SECRET_FIELDS = ["password", "apiKey", "secretValue"];

export default function EditItemModal({ item, onClose, onUpdated }) {
  const [name, setName] = useState(item.name);
  const [fields, setFields] = useState({ ...item.fields });
  const [showGen, setShowGen] = useState(false);
  const [genTarget, setGenTarget] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function setField(key, val) {
    setFields((prev) => ({ ...prev, [key]: val }));
  }

  function openGenerator(fieldKey) {
    setGenTarget(fieldKey);
    setShowGen(true);
  }

  function useGenerated(value) {
    if (genTarget) setField(genTarget, value);
    setShowGen(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return setError("Name is required.");
    setLoading(true);
    setError("");
    try {
      await updateDoc(doc(db, "vaultItems", item.id), {
        name: name.trim(),
        fields,
        updatedAt: serverTimestamp(),
      });
      onUpdated();
      onClose();
    } catch {
      setError("Failed to update item.");
    }
    setLoading(false);
  }

  const activeFields = FIELDS_BY_TYPE[item.type] || [];

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2>Edit Item</h2>
          <button className="icon-btn" onClick={onClose}><X size={20} /></button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label>Name / Title</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          {activeFields.map((fieldKey) => (
            <div className="form-group" key={fieldKey}>
              <label>{FIELD_LABELS[fieldKey]}</label>
              <div className="input-with-icon">
                <input
                  type={SECRET_FIELDS.includes(fieldKey) ? "password" : "text"}
                  value={fields[fieldKey] || ""}
                  onChange={(e) => setField(fieldKey, e.target.value)}
                  placeholder={FIELD_LABELS[fieldKey]}
                />
                {SECRET_FIELDS.includes(fieldKey) && (
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => openGenerator(fieldKey)}
                    title="Generate"
                  >
                    <Wand2 size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Saving..." : "Update Item"}
            </button>
          </div>
        </form>

        {showGen && (
          <div className="inline-generator">
            <PasswordGenerator onUse={useGenerated} />
            <button className="btn-secondary" onClick={() => setShowGen(false)}>
              Close Generator
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
