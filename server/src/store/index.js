/**
 * Lynk — In-Memory Data Store
 *
 * All runtime state lives here. Nothing is persisted to disk —
 * restarting the process resets everything.
 *
 * Data shapes
 * -----------
 * users        Map<id, { id, username, passwordHash, createdAt }>
 * usersByName  Map<username, id>                 (reverse index)
 * rooms        Map<id, { id, name, members: Set<userId>, createdAt, createdBy }>
 * messages     Map<roomId, Array<Message>>
 *   Message    { id, roomId, senderId, senderName, content, createdAt,
 *                deliveredTo: Set<userId>, readBy: Set<userId> }
 * onlineUsers  Map<userId, Set<socketId>>        (a user may have several tabs)
 * offlineQueue Map<userId, Array<Message>>       (messages queued while offline)
 */

const users = new Map();
const usersByName = new Map();
const rooms = new Map();
const messages = new Map();       // roomId → Message[]
const onlineUsers = new Map();    // userId → Set<socketId>
const offlineQueue = new Map();   // userId → Message[]

/* ------------------------------------------------------------------ */
/*  User helpers                                                       */
/* ------------------------------------------------------------------ */

function addUser(user) {
  users.set(user.id, user);
  usersByName.set(user.username.toLowerCase(), user.id);
}

function getUserById(id) {
  return users.get(id) || null;
}

function getUserByUsername(username) {
  const id = usersByName.get(username.toLowerCase());
  return id ? users.get(id) : null;
}

/* ------------------------------------------------------------------ */
/*  Room helpers                                                       */
/* ------------------------------------------------------------------ */

function addRoom(room) {
  rooms.set(room.id, room);
  if (!messages.has(room.id)) messages.set(room.id, []);
}

function getRoom(roomId) {
  return rooms.get(roomId) || null;
}

function getAllRooms() {
  return Array.from(rooms.values()).map((r) => ({
    ...r,
    members: Array.from(r.members),
  }));
}

function joinRoom(roomId, userId) {
  const room = rooms.get(roomId);
  if (room) room.members.add(userId);
  return room;
}

function leaveRoom(roomId, userId) {
  const room = rooms.get(roomId);
  if (room) room.members.delete(userId);
  return room;
}

/* ------------------------------------------------------------------ */
/*  Message helpers                                                    */
/* ------------------------------------------------------------------ */

function addMessage(msg) {
  if (!messages.has(msg.roomId)) messages.set(msg.roomId, []);
  messages.get(msg.roomId).push(msg);
  return msg;
}

function getRoomMessages(roomId) {
  return messages.get(roomId) || [];
}

function getMessageById(roomId, messageId) {
  const list = messages.get(roomId);
  if (!list) return null;
  return list.find((m) => m.id === messageId) || null;
}

function searchMessages(roomId, keyword) {
  const list = messages.get(roomId) || [];
  const lower = keyword.toLowerCase();
  return list.filter((m) => m.content.toLowerCase().includes(lower));
}

/* ------------------------------------------------------------------ */
/*  Online / offline helpers                                           */
/* ------------------------------------------------------------------ */

function setOnline(userId, socketId) {
  if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
  onlineUsers.get(userId).add(socketId);
}

function setOffline(userId, socketId) {
  const sockets = onlineUsers.get(userId);
  if (sockets) {
    sockets.delete(socketId);
    if (sockets.size === 0) onlineUsers.delete(userId);
  }
}

function isOnline(userId) {
  const sockets = onlineUsers.get(userId);
  return sockets ? sockets.size > 0 : false;
}

function getOnlineSockets(userId) {
  return onlineUsers.get(userId) || new Set();
}

/* ------------------------------------------------------------------ */
/*  Offline queue helpers                                              */
/* ------------------------------------------------------------------ */

function enqueue(userId, msg) {
  if (!offlineQueue.has(userId)) offlineQueue.set(userId, []);
  offlineQueue.get(userId).push(msg);
}

function drainQueue(userId) {
  const queued = offlineQueue.get(userId) || [];
  offlineQueue.delete(userId);
  return queued;
}

/* ------------------------------------------------------------------ */
/*  Reset (useful for tests)                                           */
/* ------------------------------------------------------------------ */

function resetAll() {
  users.clear();
  usersByName.clear();
  rooms.clear();
  messages.clear();
  onlineUsers.clear();
  offlineQueue.clear();
}

module.exports = {
  // raw maps (read-only access from other modules when needed)
  users,
  usersByName,
  rooms,
  messages,
  onlineUsers,
  offlineQueue,

  // user
  addUser,
  getUserById,
  getUserByUsername,

  // room
  addRoom,
  getRoom,
  getAllRooms,
  joinRoom,
  leaveRoom,

  // message
  addMessage,
  getRoomMessages,
  getMessageById,
  searchMessages,

  // presence
  setOnline,
  setOffline,
  isOnline,
  getOnlineSockets,

  // offline queue
  enqueue,
  drainQueue,

  // test helper
  resetAll,
};
