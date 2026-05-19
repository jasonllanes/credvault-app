import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { db } from "../firebase";
import {
  collection, query, where, getDocs, updateDoc, doc, arrayUnion,
} from "firebase/firestore";
import { useAuth } from "../contexts/AuthContext";
import { Shield, Users, CheckCircle, XCircle, LogIn } from "lucide-react";

export default function JoinRoom() {
  const { code } = useParams();
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [status, setStatus] = useState("loading"); // loading | found | not_found | disabled | already_member | joined | error
  const [room, setRoom] = useState(null);
  const [roomRef, setRoomRef] = useState(null);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    async function lookupRoom() {
      try {
        const q = query(
          collection(db, "rooms"),
          where("inviteCode", "==", code)
        );
        const snap = await getDocs(q);

        if (snap.empty) {
          setStatus("not_found");
          return;
        }

        const roomDoc = snap.docs[0];
        const data = { id: roomDoc.id, ...roomDoc.data() };
        setRoom(data);
        setRoomRef(roomDoc.ref);

        if (!data.inviteEnabled) {
          setStatus("disabled");
          return;
        }

        if (currentUser && data.members?.includes(currentUser.uid)) {
          setStatus("already_member");
          return;
        }

        setStatus("found");
      } catch (err) {
        console.error(err);
        setStatus("error");
      }
    }

    lookupRoom();
  }, [code, currentUser]);

  async function handleJoin() {
    if (!currentUser) {
      // Save invite code in sessionStorage so we can redirect back after login
      sessionStorage.setItem("pendingInvite", code);
      navigate("/login");
      return;
    }

    setJoining(true);
    try {
      await updateDoc(roomRef, {
        members: arrayUnion(currentUser.uid),
        [`memberDetails.${currentUser.uid}`]: {
          email: currentUser.email,
          displayName: currentUser.displayName || currentUser.email,
        },
      });
      setStatus("joined");
    } catch (err) {
      console.error(err);
      setStatus("error");
    }
    setJoining(false);
  }

  return (
    <div className="auth-page">
      <div className="auth-card join-card">
        <div className="auth-logo">
          <Shield size={36} className="logo-icon" />
          <h1>CredVault</h1>
        </div>

        {status === "loading" && (
          <div className="join-state">
            <div className="join-spinner" />
            <p>Looking up invite link…</p>
          </div>
        )}

        {status === "not_found" && (
          <div className="join-state join-state--error">
            <XCircle size={40} color="#ef4444" />
            <h3>Invite Not Found</h3>
            <p>This invite link is invalid or has expired.</p>
            <Link to="/vault" className="btn-primary">Go to Vault</Link>
          </div>
        )}

        {status === "disabled" && (
          <div className="join-state join-state--error">
            <XCircle size={40} color="#f59e0b" />
            <h3>Invite Disabled</h3>
            <p>The owner of <strong>{room?.name}</strong> has disabled this invite link.</p>
            <Link to="/vault" className="btn-primary">Go to Vault</Link>
          </div>
        )}

        {status === "already_member" && (
          <div className="join-state join-state--success">
            <CheckCircle size={40} color="#10b981" />
            <h3>You're already in this room</h3>
            <p>You already have access to <strong>{room?.name}</strong>.</p>
            <button className="btn-primary" onClick={() => navigate("/vault")}>
              Open Vault
            </button>
          </div>
        )}

        {status === "found" && room && (
          <div className="join-state">
            <div className="join-room-preview">
              <div className="join-room-icon" style={{ background: room.color }}>
                <Users size={28} color="#fff" />
              </div>
              <h3>{room.name}</h3>
              {room.description && <p className="join-room-desc">{room.description}</p>}
              <div className="join-room-members">
                <Users size={14} />
                {room.members?.length || 1} member{(room.members?.length || 1) !== 1 ? "s" : ""}
              </div>
            </div>

            {!currentUser ? (
              <div className="join-login-prompt">
                <p>You need to be signed in to join this room.</p>
                <button className="btn-primary" onClick={handleJoin}>
                  <LogIn size={16} /> Sign In to Join
                </button>
              </div>
            ) : (
              <button className="btn-primary join-btn" onClick={handleJoin} disabled={joining}>
                <Users size={16} />
                {joining ? "Joining…" : `Join "${room.name}"`}
              </button>
            )}
          </div>
        )}

        {status === "joined" && room && (
          <div className="join-state join-state--success">
            <CheckCircle size={40} color="#10b981" />
            <h3>You joined the room!</h3>
            <p>You now have shared access to <strong>{room.name}</strong>.</p>
            <button className="btn-primary" onClick={() => navigate("/vault")}>
              Open Vault
            </button>
          </div>
        )}

        {status === "error" && (
          <div className="join-state join-state--error">
            <XCircle size={40} color="#ef4444" />
            <h3>Something went wrong</h3>
            <p>Please try again or contact the room owner.</p>
            <Link to="/vault" className="btn-primary">Go to Vault</Link>
          </div>
        )}
      </div>
    </div>
  );
}
