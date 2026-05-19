import { generateNickname } from '../utils/nickname.js';
import { checkSocketConnectionLimit } from '../middleware/security.js';
import {
  joinRoom, leaveRoom, getRoomUsers, setUserPublicKey,
  getUserRoom, getRoomInfo, roomExists, isSocketInRoom
} from './rooms.js';

const MESSAGE_MAX_PAYLOAD_BYTES = 100 * 1024;  // 单条消息加密后 payload 上限 100KB
const ENCRYPTED_PAYLOADS_MAX_KEYS = 51;       // 房间最多 50 人，payload key 数不超过 51
const ALLOWED_MESSAGE_TYPES = new Set(['text', 'image', 'file']);
const RATE_LIMIT_WINDOW = 1000; // 1 second
const RATE_LIMIT_MAX = 10; // max messages per window

const rateLimitMap = new Map();

function checkRateLimit(socketId) {
  const now = Date.now();
  if (!rateLimitMap.has(socketId)) {
    rateLimitMap.set(socketId, { count: 1, windowStart: now });
    return true;
  }
  const entry = rateLimitMap.get(socketId);
  if (now - entry.windowStart > RATE_LIMIT_WINDOW) {
    entry.count = 1;
    entry.windowStart = now;
    return true;
  }
  entry.count++;
  return entry.count <= RATE_LIMIT_MAX;
}

export function setupSocketHandlers(io) {
  io.on('connection', (socket) => {
    if (!checkSocketConnectionLimit(socket)) return;
    let currentRoom = null;
    let currentNickname = null;

    socket.on('join-room', (data, callback) => {
      if (typeof callback !== 'function') return;
      if (!data || typeof data !== 'object') {
        return callback({ success: false, error: '无效的请求' });
      }
      const { roomId } = data;
      if (!roomId || typeof roomId !== 'string' || roomId.length > 50) {
        return callback({ success: false, error: '无效的房间ID' });
      }
      const sanitizedRoomId = roomId.replace(/[^a-zA-Z0-9\-_]/g, '');
      if (!sanitizedRoomId) {
        return callback({ success: false, error: '房间ID只能包含字母、数字、横线和下划线' });
      }

      if (currentRoom) {
        socket.leave(currentRoom);
        leaveRoom(currentRoom, socket.id);
        io.to(currentRoom).emit('user-left', {
          nickname: currentNickname,
          users: getRoomUsers(currentRoom)
        });
      }

      currentNickname = generateNickname();
      const result = joinRoom(sanitizedRoomId, socket.id, currentNickname);

      if (!result.success) {
        return callback({ success: false, error: result.error });
      }

      currentRoom = sanitizedRoomId;
      socket.join(sanitizedRoomId);

      const users = getRoomUsers(sanitizedRoomId);
      socket.to(sanitizedRoomId).emit('user-joined', {
        nickname: currentNickname,
        socketId: socket.id,
        users
      });

      callback({
        success: true,
        nickname: currentNickname,
        roomId: sanitizedRoomId,
        users
      });
    });

    socket.on('exchange-public-key', (data) => {
      if (!currentRoom) return;
      if (!data || typeof data !== 'object') return;
      const { publicKey } = data;
      if (!publicKey || typeof publicKey !== 'object') return;

      setUserPublicKey(currentRoom, socket.id, publicKey);
      socket.to(currentRoom).emit('public-key-announced', {
        socketId: socket.id,
        nickname: currentNickname,
        publicKey
      });
    });

    socket.on('encrypted-message', (data) => {
      if (!currentRoom || !checkRateLimit(socket.id)) return;
      if (!data || typeof data !== 'object') return;

      const { encryptedPayloads, messageType, timestamp, id } = data;

      if (!encryptedPayloads || typeof encryptedPayloads !== 'object') return;
      if (!messageType || !ALLOWED_MESSAGE_TYPES.has(messageType)) return;
      if (Object.keys(encryptedPayloads).length > ENCRYPTED_PAYLOADS_MAX_KEYS) return;

      const payloadStr = JSON.stringify(encryptedPayloads);
      if (payloadStr.length > MESSAGE_MAX_PAYLOAD_BYTES * ENCRYPTED_PAYLOADS_MAX_KEYS) return;

      socket.to(currentRoom).emit('encrypted-message', {
        id,
        senderSocketId: socket.id,
        senderNickname: currentNickname,
        encryptedPayloads,
        messageType,
        timestamp: Date.now()
      });
    });

    socket.on('encrypted-file-chunk', (data) => {
      if (!currentRoom || !checkRateLimit(socket.id)) return;
      if (!data || typeof data !== 'object') return;

      const { targetSocketId, chunkIndex, totalChunks, encryptedChunk, fileId, fileName, fileSize, fileType, messageType } = data;
      if (!targetSocketId || encryptedChunk === undefined) return;
      if (!isSocketInRoom(currentRoom, targetSocketId)) return;

      io.to(targetSocketId).emit('encrypted-file-chunk', {
        senderSocketId: socket.id,
        senderNickname: currentNickname,
        chunkIndex,
        totalChunks,
        encryptedChunk,
        fileId,
        fileName,
        fileSize,
        fileType,
        messageType
      });
    });

    socket.on('typing', () => {
      if (!currentRoom || !checkRateLimit(socket.id)) return;
      socket.to(currentRoom).emit('user-typing', {
        nickname: currentNickname
      });
    });

    socket.on('stop-typing', () => {
      if (!currentRoom) return;
      socket.to(currentRoom).emit('user-stop-typing', {
        nickname: currentNickname
      });
    });

    socket.on('disconnect', () => {
      rateLimitMap.delete(socket.id);
      if (currentRoom) {
        const result = leaveRoom(currentRoom, socket.id);
        if (!result?.destroyed) {
          io.to(currentRoom).emit('user-left', {
            nickname: currentNickname,
            socketId: socket.id,
            users: getRoomUsers(currentRoom)
          });
        }
      }
    });
  });
}
