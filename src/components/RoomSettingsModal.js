import React, { useState } from "react";
import {
  X, Copy, Check, RefreshCw, Link, Unlink,
  Crown, UserMinus, Trash2, Users, ShieldAlert,
} from "lucide-react";
import { db } from "../firebase";
import { doc, updateDoc, deleteDoc, arrayRemove } from "firebase/firestore";
import { useAuth } from "../contexts/AuthContext";
import { generateInviteCode, buildInviteUrl } from "../utils/inviteCode";

export default function RoomSettingsModal({ room, onClose, onUpdated, onDeleted }) {
  const { currentUser } = useAuth();
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isOwner = currentUser.uid === room.ownerId;
  const inviteUrl = buildInviteUrl(room.inviteCode);

  function copyInviteLink() {
    navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  async function toggleInvite() {
    setLoading(true);
    try {
      await updateDoc(doc(db, "rooms", room.id), {
        inviteEnabled: !room.inviteEnabled,
      });
      onUpdated();
    } catch {
      setError("Failed to update invite link.");
    }
    setLoading(false);
  }

  async function regenerateCode() {
    if (!window.confirm("Regenerate invite code? The old link will stop working.")) return;
    setLoading(true);
    try {
      await updateDoc(doc(db, "rooms", room.id), {
        inviteCode: generateInviteCode(),
      });
      onUpdated();
    } catch {
      setError("Failed to regenerate code.");
    }
    setLoading(false);
  }

  async function removeMember(uid) {
    if (uid === room.ownerId) return;
    if (!window.confirm("Remove this member from the room?")) return;
    setLoading(true);
    try {
      const updatedDetails = { ...room.memberDetails };
      delete updatedDetails[uid];
      await updateDoc(doc(db, "rooms", room.id), {
        members: arrayRemove(uid),
        memberDetails: updatedDetails,
      });
      onUpdated();
    } catch {
      setError("Failed to remove member.");
    }
    setLoading(false);
  }

  async function leaveRoom() {
    if (!window.confirm("Leave this room? You will lose access to its shared credentials.")) return;
    setLoading(true);
    try {
      const updatedDetails = { ...room.memberDetails };
      delete updatedDetails[currentUser.uid];
      await updateDoc(doc(db, "rooms", room.id), {
        members: arrayRemove(currentUser.uid),
        memberDetails: updatedDetails,
      });
      onDeleted();
      onClose();
    } catch {
      setError("Failed to leave room.");
    }
    setLoading(false);
  }

  async function deleteRoom() {
    setLoading(true);
    try {
      await deleteDoc(doc(db, "rooms", room.id));
      onDeleted();
      onClose();
    } catch {
      setError("Failed to delete room.");
    }
    setLoading(false);
  }

  const members = Object.entries(room.memberDetails || {});

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="room-dot-lg" style={{ background: room.color }} />
            <h2>{room.name}</h2>
          </div>
          <button className="icon-btn" onClick={onClose}><X size={20} /></button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {/* Invite Link Section */}
        <div className="settings-section">
          <h4><Link size={15} /> Invite Link</h4>

          {room.inviteEnabled ? (
            <>
              <div className="invite-link-box">
                <code className="invite-url">{inviteUrl}</code>
                <button className="icon-btn" onClick={copyInviteLink} title="Copy link">
                  {copied ? <Check size={16} color="#10b981" /> : <Copy size={16} />}
                </button>
              </div>
              {copied && <span className="invite-copied-msg">Link copied!</span>}
              <div className="invite-code-row">
                <span>Code:</span>
                <code className="invite-code-badge">{room.inviteCode}</code>
              </div>
            </>
          ) : (
            <div className="invite-disabled-msg">
              <Unlink size={15} /> Invite link is currently disabled.
            </div>
          )}

          {isOwner && (
            <div className="settings-actions-row">
              <button
                className="btn-secondary small-btn"
                onClick={toggleInvite}
                disabled={loading}
              >
                {room.inviteEnabled ? <><Unlink size={14} /> Disable Link</> : <><Link size={14} /> Enable Link</>}
              </button>
              {room.inviteEnabled && (
                <button
                  className="btn-secondary small-btn"
                  onClick={regenerateCode}
                  disabled={loading}
                >
                  <RefreshCw size={14} /> New Code
                </button>
              )}
            </div>
          )}
        </div>

        {/* Members Section */}
        <div className="settings-section">
          <h4><Users size={15} /> Members ({members.length})</h4>
          <div className="members-list">
            {members.map(([uid, detail]) => (
              <div key={uid} className="member-row">
                <div className="member-avatar">
                  {(detail.displayName || detail.email || "?")[0].toUpperCase()}
                </div>
                <div className="member-info">
                  <span className="member-name">{detail.displayName || detail.email}</span>
                  <span className="member-email">{detail.email}</span>
                </div>
                <div className="member-badges">
                  {uid === room.ownerId && (
                    <span className="owner-badge"><Crown size={12} /> Owner</span>
                  )}
                  {uid === currentUser.uid && uid !== room.ownerId && (
                    <span className="you-badge">You</span>
                  )}
                </div>
                {isOwner && uid !== room.ownerId && (
                  <button
                    className="icon-btn small danger"
                    onClick={() => removeMember(uid)}
                    title="Remove member"
                    disabled={loading}
                  >
                    <UserMinus size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Danger Zone */}
        <div className="settings-section danger-zone">
          <h4><ShieldAlert size={15} /> Danger Zone</h4>
          {isOwner ? (
            confirmDelete ? (
              <div className="confirm-delete-row">
                <span>This will permanently delete the room and all shared items.</span>
                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                  <button className="btn-secondary" onClick={() => setConfirmDelete(false)}>Cancel</button>
                  <button className="btn-danger" onClick={deleteRoom} disabled={loading}>
                    <Trash2 size={14} /> Yes, Delete Room
                  </button>
                </div>
              </div>
            ) : (
              <button className="btn-danger" onClick={() => setConfirmDelete(true)}>
                <Trash2 size={14} /> Delete Room
              </button>
            )
          ) : (
            <button className="btn-danger" onClick={leaveRoom} disabled={loading}>
              <UserMinus size={14} /> Leave Room
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
