import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "../contexts/AuthContext";
import { db } from "../firebase";
import {
  collection, query, where, onSnapshot, doc, deleteDoc,
} from "firebase/firestore";
import Navbar from "../components/Navbar";
import VaultItem from "../components/VaultItem";
import AddItemModal from "../components/AddItemModal";
import EditItemModal from "../components/EditItemModal";
import GroupModal from "../components/GroupModal";
import CreateRoomModal from "../components/CreateRoomModal";
import RoomSettingsModal from "../components/RoomSettingsModal";
import PasswordGenerator from "../components/PasswordGenerator";
import {
  Plus, FolderPlus, Search, Wand2, Folder, FolderOpen,
  Trash2, ChevronDown, ChevronRight, DoorOpen, Settings2, Lock,
} from "lucide-react";

export default function Vault() {
  const { currentUser } = useAuth();
  const [items, setItems] = useState([]);
  const [roomItems, setRoomItems] = useState([]);
  const [groups, setGroups] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  // null = all personal, "__ungrouped__" = ungrouped personal, groupId, or "room:<roomId>"
  const [activeGroup, setActiveGroup] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [showGroup, setShowGroup] = useState(false);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [showRoomSettings, setShowRoomSettings] = useState(null); // room object
  const [showGen, setShowGen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [expandedGroups, setExpandedGroups] = useState({});
  const [expandedRooms, setExpandedRooms] = useState({});
  const [loadingItems, setLoadingItems] = useState(true);
  const [firestoreError, setFirestoreError] = useState("");

  // Personal vault items
  useEffect(() => {
    if (!currentUser) return;
    const q = query(collection(db, "vaultItems"), where("userId", "==", currentUser.uid));
    const unsub = onSnapshot(q, (snap) => {
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      docs.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
      setItems(docs);
      setFirestoreError("");
      setLoadingItems(false);
    }, (err) => {
      setFirestoreError(err.message);
      setLoadingItems(false);
    });
    return unsub;
  }, [currentUser]);

  // Personal groups
  useEffect(() => {
    if (!currentUser) return;
    const q = query(collection(db, "groups"), where("userId", "==", currentUser.uid));
    const unsub = onSnapshot(q, (snap) => {
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      docs.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
      setGroups(docs);
    }, (err) => console.error("Groups error:", err));
    return unsub;
  }, [currentUser]);

  // Rooms the user is a member of
  useEffect(() => {
    if (!currentUser) return;
    const q = query(collection(db, "rooms"), where("members", "array-contains", currentUser.uid));
    const unsub = onSnapshot(q, (snap) => {
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      docs.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
      setRooms(docs);
    }, (err) => console.error("Rooms error:", err));
    return unsub;
  }, [currentUser]);

  // Room vault items (items where roomId is set)
  useEffect(() => {
    if (!currentUser) return;
    const q = query(collection(db, "roomItems"), where("members", "array-contains", currentUser.uid));
    // We'll use a separate collection for room items to simplify security rules
    // Fallback: listen per room below via rooms state
  }, [currentUser]);

  // Listen to roomItems for all rooms the user is in
  useEffect(() => {
    if (!currentUser || rooms.length === 0) return;
    const roomIds = rooms.map((r) => r.id);
    if (roomIds.length === 0) return;

    // Listen to vaultItems where roomId is in user's rooms
    const q = query(collection(db, "vaultItems"), where("roomId", "in", roomIds.slice(0, 10)));
    const unsub = onSnapshot(q, (snap) => {
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      docs.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
      setRoomItems(docs);
    }, (err) => console.error("Room items error:", err));
    return unsub;
  }, [currentUser, rooms]);

  const refresh = useCallback(() => {}, []);

  async function deleteGroup(groupId) {
    if (!window.confirm("Delete this group? Items inside will become ungrouped.")) return;
    await deleteDoc(doc(db, "groups", groupId));
    if (activeGroup === groupId) setActiveGroup(null);
  }

  function toggleGroup(id) {
    setExpandedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  }
  function toggleRoom(id) {
    setExpandedRooms((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const activeRoomId = activeGroup?.startsWith?.("room:")
    ? activeGroup.replace("room:", "")
    : null;

  // Determine which items to show
  const sourceItems = activeRoomId
    ? roomItems.filter((i) => i.roomId === activeRoomId)
    : items;

  const filtered = sourceItems.filter((item) => {
    const matchSearch =
      !search ||
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      Object.values(item.fields || {}).join(" ").toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === "all" || item.type === filterType;
    const matchGroup = activeRoomId
      ? true
      : activeGroup === null
      ? true
      : activeGroup === "__ungrouped__"
      ? !item.groupId
      : item.groupId === activeGroup;
    return matchSearch && matchType && matchGroup;
  });

  const ungroupedItems = filtered.filter((i) => !i.groupId && !i.roomId);
  const itemsByGroup = groups.reduce((acc, g) => {
    acc[g.id] = filtered.filter((i) => i.groupId === g.id);
    return acc;
  }, {});

  const allItemsCount = items.length;

  return (
    <div className="vault-layout">
      <Navbar />

      <div className="vault-container">
        {/* Sidebar */}
        <aside className="sidebar">
          <div className="sidebar-section">
            <h4>Filters</h4>
            {["all", "account", "credential", "secret"].map((t) => (
              <button
                key={t}
                className={`sidebar-btn ${!activeRoomId && filterType === t && activeGroup === null ? "active" : ""}`}
                onClick={() => { setFilterType(t); setActiveGroup(null); }}
              >
                {t === "all" ? "All Items" : t.charAt(0).toUpperCase() + t.slice(1) + "s"}
                <span className="count-badge">
                  {t === "all" ? allItemsCount : items.filter((i) => i.type === t).length}
                </span>
              </button>
            ))}
          </div>

          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <h4>Groups</h4>
              <button className="icon-btn small" onClick={() => setShowGroup(true)} title="New Group">
                <FolderPlus size={16} />
              </button>
            </div>

            <button
              className={`sidebar-btn ${activeGroup === "__ungrouped__" ? "active" : ""}`}
              onClick={() => setActiveGroup("__ungrouped__")}
            >
              Ungrouped
              <span className="count-badge">{items.filter((i) => !i.groupId && !i.roomId).length}</span>
            </button>

            {groups.map((g) => (
              <div key={g.id} className="group-entry">
                <button
                  className={`sidebar-btn group-btn ${activeGroup === g.id ? "active" : ""}`}
                  onClick={() => setActiveGroup(g.id)}
                >
                  <span className="group-dot" style={{ background: g.color }} />
                  {g.name}
                  <span className="count-badge">{items.filter((i) => i.groupId === g.id).length}</span>
                </button>
                <button className="icon-btn small danger" onClick={() => deleteGroup(g.id)} title="Delete group">
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>

          {/* Private Rooms */}
          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <h4>Private Rooms</h4>
              <button className="icon-btn small" onClick={() => setShowCreateRoom(true)} title="Create Room">
                <DoorOpen size={16} />
              </button>
            </div>

            {rooms.length === 0 && (
              <p className="sidebar-empty">No rooms yet. Create one to share credentials.</p>
            )}

            {rooms.map((r) => {
              const rKey = `room:${r.id}`;
              const rCount = roomItems.filter((i) => i.roomId === r.id).length;
              return (
                <div key={r.id} className="group-entry">
                  <button
                    className={`sidebar-btn group-btn room-btn ${activeGroup === rKey ? "active" : ""}`}
                    onClick={() => setActiveGroup(rKey)}
                  >
                    <Lock size={13} style={{ color: r.color, flexShrink: 0 }} />
                    <span className="room-name-text">{r.name}</span>
                    <span className="count-badge">{rCount}</span>
                  </button>
                  <button
                    className="icon-btn small"
                    onClick={() => setShowRoomSettings(r)}
                    title="Room settings"
                  >
                    <Settings2 size={13} />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="sidebar-section">
            <button className={`sidebar-btn ${showGen ? "active" : ""}`} onClick={() => setShowGen(!showGen)}>
              <Wand2 size={16} />
              Password Generator
            </button>
          </div>
        </aside>

        {/* Main content */}
        <main className="vault-main">
          {/* Room header banner */}
          {activeRoomId && (() => {
            const room = rooms.find((r) => r.id === activeRoomId);
            if (!room) return null;
            return (
              <div className="room-banner" style={{ borderLeftColor: room.color }}>
                <Lock size={16} style={{ color: room.color }} />
                <div>
                  <strong>{room.name}</strong>
                  <span>{room.members?.length} member{room.members?.length !== 1 ? "s" : ""} · Shared room</span>
                </div>
                <button className="btn-secondary small-btn" onClick={() => setShowRoomSettings(room)}>
                  <Settings2 size={14} /> Settings
                </button>
              </div>
            );
          })()}

          <div className="vault-toolbar">
            <div className="search-box">
              <Search size={18} />
              <input
                type="text"
                placeholder="Search items..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button className="btn-primary" onClick={() => setShowAdd(true)}>
              <Plus size={18} />
              Add Item
            </button>
          </div>

          {showGen && <div className="gen-panel-wrapper"><PasswordGenerator /></div>}

          {firestoreError && (
            <div className="alert alert-error">
              <strong>Firestore error:</strong> {firestoreError}
              <br />
              <small>Go to Firebase Console → Firestore → Rules and publish the security rules from CLAUDE.md.</small>
            </div>
          )}

          {loadingItems ? (
            <div className="empty-state">Loading...</div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <span>No items found.</span>
              <button className="btn-primary" onClick={() => setShowAdd(true)}>
                <Plus size={16} /> Add your first item
              </button>
            </div>
          ) : (
            <div className="items-list">
              {/* Room view — flat list */}
              {activeRoomId && filtered.map((item) => (
                <VaultItem key={item.id} item={item} onDeleted={refresh} onEdit={setEditItem} />
              ))}

              {/* Personal vault — ungrouped */}
              {!activeRoomId && (activeGroup === null || activeGroup === "__ungrouped__") &&
                ungroupedItems.map((item) => (
                  <VaultItem key={item.id} item={item} onDeleted={refresh} onEdit={setEditItem} />
                ))}

              {/* Personal vault — groups */}
              {!activeRoomId && activeGroup === null &&
                groups.map((g) => {
                  const gItems = itemsByGroup[g.id];
                  if (!gItems?.length) return null;
                  const isOpen = expandedGroups[g.id] !== false;
                  return (
                    <div key={g.id} className="group-section">
                      <div
                        className="group-section-header"
                        onClick={() => toggleGroup(g.id)}
                        style={{ borderLeftColor: g.color }}
                      >
                        {isOpen ? <FolderOpen size={18} /> : <Folder size={18} />}
                        <span>{g.name}</span>
                        <span className="count-badge">{gItems.length}</span>
                        {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      </div>
                      {isOpen && gItems.map((item) => (
                        <VaultItem key={item.id} item={item} onDeleted={refresh} onEdit={setEditItem} />
                      ))}
                    </div>
                  );
                })}

              {/* Single group view */}
              {!activeRoomId && activeGroup && activeGroup !== "__ungrouped__" &&
                filtered.map((item) => (
                  <VaultItem key={item.id} item={item} onDeleted={refresh} onEdit={setEditItem} />
                ))}

              {/* All view — show room sections too */}
              {!activeRoomId && activeGroup === null && rooms.map((r) => {
                const rItems = roomItems.filter((i) => i.roomId === r.id).filter((item) => {
                  const matchSearch = !search || item.name.toLowerCase().includes(search.toLowerCase());
                  const matchType = filterType === "all" || item.type === filterType;
                  return matchSearch && matchType;
                });
                if (!rItems.length) return null;
                const isOpen = expandedRooms[r.id] !== false;
                return (
                  <div key={r.id} className="group-section room-section">
                    <div
                      className="group-section-header room-section-header"
                      onClick={() => toggleRoom(r.id)}
                      style={{ borderLeftColor: r.color }}
                    >
                      <Lock size={16} style={{ color: r.color }} />
                      <span>{r.name}</span>
                      <span className="room-shared-badge">Shared</span>
                      <span className="count-badge">{rItems.length}</span>
                      {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </div>
                    {isOpen && rItems.map((item) => (
                      <VaultItem key={item.id} item={item} onDeleted={refresh} onEdit={setEditItem} />
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>

      {showAdd && (
        <AddItemModal
          groupId={activeGroup && !activeGroup.startsWith("room:") && activeGroup !== "__ungrouped__" ? activeGroup : null}
          roomId={activeRoomId}
          rooms={rooms}
          onClose={() => setShowAdd(false)}
          onAdded={refresh}
        />
      )}

      {editItem && (
        <EditItemModal item={editItem} onClose={() => setEditItem(null)} onUpdated={refresh} />
      )}

      {showGroup && (
        <GroupModal onClose={() => setShowGroup(false)} onAdded={refresh} />
      )}

      {showCreateRoom && (
        <CreateRoomModal
          onClose={() => setShowCreateRoom(false)}
          onCreated={refresh}
        />
      )}

      {showRoomSettings && (
        <RoomSettingsModal
          room={showRoomSettings}
          onClose={() => setShowRoomSettings(null)}
          onUpdated={() => setShowRoomSettings(null)}
          onDeleted={() => { setShowRoomSettings(null); setActiveGroup(null); }}
        />
      )}
    </div>
  );
}
