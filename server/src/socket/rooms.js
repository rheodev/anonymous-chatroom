const rooms = new Map();

export function createRoom(roomId, options = {}) {
  if (rooms.has(roomId)) {
    return { success: false, error: '房间已存在' };
  }
  rooms.set(roomId, {
    id: roomId,
    users: new Map(),
    createdAt: Date.now(),
    maxUsers: options.maxUsers || 50
  });
  return { success: true };
}

export function joinRoom(roomId, socketId, nickname) {
  if (!rooms.has(roomId)) {
    createRoom(roomId);
  }
  const room = rooms.get(roomId);
  if (room.users.size >= room.maxUsers) {
    return { success: false, error: '房间已满' };
  }
  room.users.set(socketId, { nickname, joinedAt: Date.now(), publicKey: null });
  return { success: true, userCount: room.users.size };
}

export function leaveRoom(roomId, socketId) {
  if (!rooms.has(roomId)) return;
  const room = rooms.get(roomId);
  room.users.delete(socketId);
  if (room.users.size === 0) {
    rooms.delete(roomId);
    return { destroyed: true };
  }
  return { destroyed: false, userCount: room.users.size };
}

export function getRoomUsers(roomId) {
  if (!rooms.has(roomId)) return [];
  const room = rooms.get(roomId);
  return Array.from(room.users.entries()).map(([socketId, data]) => ({
    socketId,
    nickname: data.nickname,
    publicKey: data.publicKey
  }));
}

export function setUserPublicKey(roomId, socketId, publicKey) {
  if (!rooms.has(roomId)) return false;
  const room = rooms.get(roomId);
  const user = room.users.get(socketId);
  if (!user) return false;
  user.publicKey = publicKey;
  return true;
}

export function getUserRoom(socketId) {
  for (const [roomId, room] of rooms) {
    if (room.users.has(socketId)) {
      return roomId;
    }
  }
  return null;
}

export function roomExists(roomId) {
  return rooms.has(roomId);
}

export function isSocketInRoom(roomId, socketId) {
  if (!rooms.has(roomId)) return false;
  return rooms.get(roomId).users.has(socketId);
}

export function getRoomInfo(roomId) {
  if (!rooms.has(roomId)) return null;
  const room = rooms.get(roomId);
  return {
    id: room.id,
    userCount: room.users.size,
    maxUsers: room.maxUsers,
    createdAt: room.createdAt
  };
}
