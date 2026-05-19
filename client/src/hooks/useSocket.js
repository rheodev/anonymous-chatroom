import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { E2EEManager, exportPublicKey } from '../crypto/e2ee';

async function exportCurrentPublicKey(e2ee) {
  if (!e2ee.keyPair?.publicKey) return null;
  return exportPublicKey(e2ee.keyPair.publicKey).catch(() => null);
}

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

export function useSocket() {
  const socketRef = useRef(null);
  const e2eeRef = useRef(new E2EEManager());
  const [connected, setConnected] = useState(false);
  const [roomId, setRoomId] = useState(null);
  const [nickname, setNickname] = useState(null);
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [typingUsers, setTypingUsers] = useState(new Set());

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10
    });
    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socket.on('user-joined', async (data) => {
      setUsers(data.users);
      setMessages(prev => [...prev, {
        id: `sys-${Date.now()}`,
        type: 'system',
        content: `${data.nickname} 加入了聊天室`,
        timestamp: Date.now()
      }]);
      // 只添加新成员，不重新初始化密钥对（否则会破坏与已有成员的共享密钥）
      if (data.publicKey && e2eeRef.current.keyPair) {
        await e2eeRef.current.addPeer(data.socketId, data.publicKey).catch(() => {});
        // 将自己的当前公钥告知新成员
        const myPublicKey = await exportCurrentPublicKey(e2eeRef.current);
        if (myPublicKey) {
          socket.emit('exchange-public-key', { publicKey: myPublicKey });
        }
      }
    });

    socket.on('user-left', (data) => {
      setUsers(data.users);
      e2eeRef.current.removePeer(data.socketId);
      setMessages(prev => [...prev, {
        id: `sys-${Date.now()}`,
        type: 'system',
        content: `${data.nickname} 离开了聊天室`,
        timestamp: Date.now()
      }]);
    });

    socket.on('public-key-announced', async (data) => {
      await e2eeRef.current.addPeer(data.socketId, data.publicKey).catch(() => {});
    });

    socket.on('encrypted-message', async (data) => {
      const myPayload = data.encryptedPayloads[socket.id];
      if (!myPayload) return;
      try {
        const decrypted = await e2eeRef.current.decryptFrom(data.senderSocketId, myPayload);
        let content = decrypted;
        let fileName, fileSize, fileType;
        if (data.messageType === 'image' || data.messageType === 'file') {
          const parsed = JSON.parse(decrypted);
          content = parsed.data;
          fileName = parsed.fileName;
          fileSize = parsed.fileSize;
          fileType = parsed.fileType;
        }
        setMessages(prev => [...prev, {
          id: data.id,
          type: data.messageType,
          content,
          sender: data.senderNickname,
          senderSocketId: data.senderSocketId,
          timestamp: data.timestamp,
          isMine: false,
          fileName,
          fileSize,
          fileType
        }]);
      } catch (err) {
        console.error('Decryption failed:', err);
      }
    });

    socket.on('user-typing', (data) => {
      setTypingUsers(prev => new Set([...prev, data.nickname]));
    });

    socket.on('user-stop-typing', (data) => {
      setTypingUsers(prev => {
        const next = new Set(prev);
        next.delete(data.nickname);
        return next;
      });
    });

    return () => {
      socket.disconnect();
      e2eeRef.current.reset();
    };
  }, []);

  const joinRoom = useCallback(async (targetRoomId) => {
    if (!socketRef.current) throw new Error('未连接');

    e2eeRef.current.reset();
    e2eeRef.current = new E2EEManager();
    const myPublicKey = await e2eeRef.current.initialize();

    return new Promise((resolve, reject) => {
      socketRef.current.emit('join-room', { roomId: targetRoomId }, async (response) => {
        if (!response?.success) {
          return reject(new Error(response?.error || '加入失败'));
        }
        try {
          setRoomId(response.roomId);
          setNickname(response.nickname);
          setUsers(response.users);
          setMessages([{
            id: `sys-${Date.now()}`,
            type: 'system',
            content: `你以 "${response.nickname}" 的身份加入了房间`,
            timestamp: Date.now()
          }]);

          socketRef.current.emit('exchange-public-key', { publicKey: myPublicKey });

          for (const user of response.users) {
            if (user.socketId !== socketRef.current.id && user.publicKey) {
              await e2eeRef.current.addPeer(user.socketId, user.publicKey).catch(() => {});
            }
          }
          resolve(response);
        } catch (err) {
          reject(err);
        }
      });
    });
  }, []);

  const sendMessage = useCallback(async (content) => {
    if (!socketRef.current || !roomId) return;
    const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    try {
      const encryptedPayloads = await e2eeRef.current.encryptForAll(content);
      socketRef.current.emit('encrypted-message', {
        id: msgId,
        encryptedPayloads,
        messageType: 'text',
        timestamp: Date.now()
      });

      setMessages(prev => [...prev, {
        id: msgId,
        type: 'text',
        content,
        sender: nickname,
        isMine: true,
        timestamp: Date.now()
      }]);
    } catch (err) {
      console.error('Encryption failed:', err);
      throw err;
    }
  }, [roomId, nickname]);

  const sendFile = useCallback(async (file, messageType = 'file') => {
    if (!socketRef.current || !roomId) return;
    const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result;
      const payload = JSON.stringify({
        data: base64,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type
      });

      try {
        const encryptedPayloads = await e2eeRef.current.encryptForAll(payload);
        socketRef.current.emit('encrypted-message', {
          id: msgId,
          encryptedPayloads,
          messageType,
          timestamp: Date.now()
        });

        setMessages(prev => [...prev, {
          id: msgId,
          type: messageType,
          content: base64,
          sender: nickname,
          isMine: true,
          timestamp: Date.now(),
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type
        }]);
      } catch (err) {
        console.error('File encryption failed:', err);
        throw err;
      }
    };
    reader.onerror = () => {
      throw new Error('File read failed');
    };
    reader.readAsDataURL(file);
  }, [roomId, nickname]);

  const emitTyping = useCallback(() => {
    if (socketRef.current && roomId) {
      socketRef.current.emit('typing');
    }
  }, [roomId]);

  const emitStopTyping = useCallback(() => {
    if (socketRef.current && roomId) {
      socketRef.current.emit('stop-typing');
    }
  }, [roomId]);

  return {
    connected,
    roomId,
    nickname,
    users,
    messages,
    typingUsers,
    joinRoom,
    sendMessage,
    sendFile,
    emitTyping,
    emitStopTyping,
    socketId: socketRef.current?.id
  };
}
