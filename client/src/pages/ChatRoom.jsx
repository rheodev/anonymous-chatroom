import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../hooks/useSocket';
import MessageList from '../components/MessageList';
import MessageInput from '../components/MessageInput';
import UserList from '../components/UserList';
import { ArrowLeft, Wifi, WifiOff, Copy, Check } from 'lucide-react';

export default function ChatRoom() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const {
    connected, roomId: joinedRoom, nickname, users, messages,
    typingUsers, joinRoom, sendMessage, sendFile
  } = useSocket();
  const [joining, setJoining] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (!roomId) return;
    joinRoom(roomId)
      .then(() => setJoining(false))
      .catch((err) => {
        setError(err.message);
        setJoining(false);
      });
  }, [roomId, joinRoom]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleCopyRoomId = () => {
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (joining) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-dark-400 text-sm">正在进入房间...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <div className="w-12 h-12 bg-red-600/20 rounded-xl flex items-center justify-center mx-auto mb-4">
            <WifiOff className="w-6 h-6 text-red-400" />
          </div>
          <h2 className="text-white font-medium mb-2">进入失败</h2>
          <p className="text-dark-400 text-sm mb-4">{error}</p>
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 bg-dark-800 hover:bg-dark-700 text-white rounded-lg text-sm transition-all"
          >
            返回首页
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-dark-900/80 backdrop-blur border-b border-dark-800 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/')}
              className="p-2 hover:bg-dark-800 rounded-lg transition-all -ml-2"
            >
              <ArrowLeft className="w-5 h-5 text-dark-400" />
            </button>
            <div className="flex items-center gap-2">
              <h1 className="font-medium text-white text-sm">房间 {roomId}</h1>
              <button
                onClick={handleCopyRoomId}
                className="p-1.5 hover:bg-dark-800 rounded transition-all"
                title="复制房间ID"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-dark-500" />}
              </button>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className={`flex items-center gap-1.5 text-xs ${connected ? 'text-emerald-400' : 'text-red-400'}`}>
              {connected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {connected ? '已连接' : '断开'}
            </span>
            <div className="hidden sm:block">
              <UserList users={users} currentNickname={nickname} />
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto flex overflow-hidden">
        <div className="flex-1 flex flex-col min-w-0">
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
            <MessageList messages={messages} />
            {typingUsers.size > 0 && (
              <div className="flex items-center gap-2 text-dark-500 text-xs px-1">
                <span className="flex gap-0.5">
                  <span className="w-1 h-1 bg-dark-500 rounded-full animate-bounce"></span>
                  <span className="w-1 h-1 bg-dark-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></span>
                  <span className="w-1 h-1 bg-dark-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                </span>
                <span>{Array.from(typingUsers).slice(0, 2).join(', ')} 正在输入...</span>
              </div>
            )}
          </div>

          <MessageInput
            onSendMessage={sendMessage}
            onSendFile={sendFile}
            disabled={!connected}
          />
        </div>

        <aside className="hidden lg:block w-60 border-l border-dark-800 bg-dark-900/30 p-4">
          <UserList users={users} currentNickname={nickname} expanded />
          <div className="mt-6 pt-4 border-t border-dark-800">
            <h3 className="text-xs font-medium text-dark-500 uppercase tracking-wider mb-3">安全信息</h3>
            <div className="space-y-2 text-xs text-dark-400">
              <p className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                端到端加密已启用
              </p>
              <p className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                服务端无法解密内容
              </p>
              <p className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
                刷新页面将清空记录
              </p>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
