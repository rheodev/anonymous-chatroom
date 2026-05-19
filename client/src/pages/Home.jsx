import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Plus, LogIn, Shield, Lock, Eye } from 'lucide-react';

export default function Home() {
  const [roomInput, setRoomInput] = useState('');
  const [mode, setMode] = useState('join');
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    const id = roomInput.trim().replace(/[^a-zA-Z0-9\-_]/g, '');
    if (!id) return;
    navigate(`/room/${id}`);
  };

  const handleCreateRoom = () => {
    const id = Math.random().toString(36).slice(2, 10);
    navigate(`/room/${id}`);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-600/20 rounded-2xl mb-4">
            <MessageSquare className="w-8 h-8 text-indigo-400" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">匿名聊天室</h1>
          <p className="text-dark-400 text-sm">端到端加密 · 零日志 · 完全匿名</p>
        </div>

        <div className="bg-dark-900/50 backdrop-blur border border-dark-700/50 rounded-2xl p-6 shadow-2xl">
          <div className="flex gap-2 mb-6">
            <button
              onClick={() => setMode('join')}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all ${
                mode === 'join'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                  : 'bg-dark-800 text-dark-400 hover:text-dark-200'
              }`}
            >
              <LogIn className="w-4 h-4 inline mr-1.5 -mt-0.5" />
              加入房间
            </button>
            <button
              onClick={() => setMode('create')}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all ${
                mode === 'create'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                  : 'bg-dark-800 text-dark-400 hover:text-dark-200'
              }`}
            >
              <Plus className="w-4 h-4 inline mr-1.5 -mt-0.5" />
              创建房间
            </button>
          </div>

          {mode === 'join' ? (
            <form onSubmit={handleSubmit}>
              <input
                type="text"
                value={roomInput}
                onChange={(e) => setRoomInput(e.target.value)}
                placeholder="输入房间ID..."
                maxLength={50}
                className="w-full px-4 py-3 bg-dark-800 border border-dark-600/50 rounded-xl text-white placeholder-dark-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/25 transition-all text-sm"
              />
              <button
                type="submit"
                disabled={!roomInput.trim()}
                className="w-full mt-3 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-dark-700 disabled:text-dark-500 text-white rounded-xl font-medium transition-all text-sm shadow-lg shadow-indigo-600/25 disabled:shadow-none"
              >
                加入聊天
              </button>
            </form>
          ) : (
            <div>
              <p className="text-dark-400 text-sm mb-4 text-center">
                将自动生成一个随机房间ID，分享给好友即可加入
              </p>
              <button
                onClick={handleCreateRoom}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-medium transition-all text-sm shadow-lg shadow-indigo-600/25"
              >
                创建新房间
              </button>
            </div>
          )}
        </div>

        <div className="mt-8 grid grid-cols-3 gap-3">
          <div className="bg-dark-900/30 border border-dark-800/50 rounded-xl p-3 text-center">
            <Lock className="w-5 h-5 text-emerald-400 mx-auto mb-1.5" />
            <p className="text-xs text-dark-400">端到端加密</p>
          </div>
          <div className="bg-dark-900/30 border border-dark-800/50 rounded-xl p-3 text-center">
            <Eye className="w-5 h-5 text-amber-400 mx-auto mb-1.5" />
            <p className="text-xs text-dark-400">阅后即焚</p>
          </div>
          <div className="bg-dark-900/30 border border-dark-800/50 rounded-xl p-3 text-center">
            <Shield className="w-5 h-5 text-blue-400 mx-auto mb-1.5" />
            <p className="text-xs text-dark-400">零日志</p>
          </div>
        </div>
      </div>
    </div>
  );
}
