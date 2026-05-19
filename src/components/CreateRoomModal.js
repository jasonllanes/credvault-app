import React, { useState } from "react";
import { X, Copy, Check, Users } from "lucide-react";
import { db } from "../firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { useAuth } from "../contexts/AuthContext";
import { generateInviteCode, buildInviteUrl } from "../utils/inviteCode";

const ROOM_COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899"];

export default function CreateRoomModal({ onClose, onCreated }) {
  const { currentUser } = useAuth();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(ROOM_COLORS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [createdRoom, setCreatedRoom] = useState(null);
  const [copied, setCopied] = useState(false);

  async function handleCreate(e) {
    e.preventDefault();
    if (!name.trim()) return setError("Room name is required.");
    setLoading(true);
    setError("");

    const inviteCode = generateInviteCode();
    try {
      const docRef = await addDoc(collection(db, "rooms"), {
        name: name.trim(),
        description: description.trim(),
        color,
        ownerId: currentUser.uid,
        members: [currentUser.uid],
        memberDetails: {
          [currentUser.uid]: {
            email: currentUser.email,
            displayName: currentUser.displayName || currentUser.email,
          },
        },
        inviteCode,
        inviteEnabled: true,
        createdAt: serverTimestamp(),
      });
      setCreatedRoom({ id: docRef.id, inviteCode, name: name.trim() });
      onCreated();
    } catch (err) {
      setError("Failed to create room.");
    }
    setLoading(false);
  }

  function copyInvite() {
    navigator.clipboard.writeText(buildInviteUrl(createdRoom.inviteCode));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  if (createdRoom) {
    return (
      <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <div className="modal">
          <div className="modal-header">
            <h2>Room Created!</h2>
            <button className="icon-btn" onClick={onClose}><X size={20} /></button>
          </div>

          <div className="room-created-success">
            <div className="room-created-icon" style={{ background: color }}>
              <Users size={28} color="#fff" />
            </div>
            <h3>{createdRoom.name}</h3>
            <p>Share this invite link with people you want to give access to this room.</p>

            <div className="invite-link-box">
              <code className="invite-url">{buildInviteUrl(createdRoom.inviteCode)}</code>
              <button className="icon-btn" onClick={copyInvite} title="Copy link">
                {copied ? <Check size={18} color="#10b981" /> : <Copy size={18} />}
              </button>
            </div>
            {copied && <span className="invite-copied-msg">Link copied to clipboard!</span>}

            <div className="invite-code-row">
              <span>Invite code:</span>
              <code className="invite-code-badge">{createdRoom.inviteCode}</code>
            </div>
          </div>

          <div className="modal-actions">
            <button className="btn-primary" onClick={onClose}>Done</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2>Create Private Room</h2>
          <button className="icon-btn" onClick={onClose}><X size={20} /></button>
        </div>

        <p className="modal-subtitle">
          A private room lets you share credentials with specific people via an invite link.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleCreate} className="modal-form">
          <div className="form-group">
            <label>Room Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Team Credentials, Family Accounts"
              required
            />
          </div>

          <div className="form-group">
            <label>Description (optional)</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this room for?"
            />
          </div>

          <div className="form-group">
            <label>Color</label>
            <div className="color-picker">
              {ROOM_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`color-dot ${color === c ? "selected" : ""}`}
                  style={{ background: c }}
                  onClick={() => setColor(c)}
                />
              ))}
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Creating..." : "Create Room"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
