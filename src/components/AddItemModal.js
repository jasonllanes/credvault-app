import React, { useState } from "react";
import { X, Wand2 } from "lucide-react";
import { db } from "../firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { useAuth } from "../contexts/AuthContext";
import PasswordGenerator from "./PasswordGenerator";

const ITEM_TYPES = ["account", "credential", "secret"];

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

export default function AddItemModal({ groupId, roomId, rooms = [], onClose, onAdded }) {
  const { currentUser } = useAuth();
  const [type, setType] = useState("account");
  const [name, setName] = useState("");
  const [fields, setFields] = useState({});
  const [selectedRoomId, setSelectedRoomId] = useState(roomId || "");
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
      const docData = {
        name: name.trim(),
        type,
        fields,
        userId: currentUser.uid,
        groupId: selectedRoomId ? null : (groupId || null),
        roomId: selectedRoomId || null,
        addedBy: currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await addDoc(collection(db, "vaultItems"), docData);
      onAdded();
      onClose();
    } catch (err) {
      setError("Failed to save item.");
    }
    setLoading(false);
  }

  const activeFields = FIELDS_BY_TYPE[type];

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2>Add New Item</h2>
          <button className="icon-btn" onClick={onClose}><X size={20} /></button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label>Item Type</label>
            <div className="type-tabs">
              {ITEM_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`type-tab ${type === t ? "active" : ""}`}
                  onClick={() => { setType(t); setFields({}); }}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label>Name / Title</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`e.g. My ${type}`}
              required
            />
          </div>

          {rooms.length > 0 && (
            <div className="form-group">
              <label>Save to</label>
              <select
                value={selectedRoomId}
                onChange={(e) => setSelectedRoomId(e.target.value)}
                className="room-select"
              >
                <option value="">My Personal Vault</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>🔒 {r.name} (Shared Room)</option>
                ))}
              </select>
            </div>
          )}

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
              {loading ? "Saving..." : "Save Item"}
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
