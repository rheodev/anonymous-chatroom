import { Users } from 'lucide-react';

export default function UserList({ users, currentNickname, expanded = false }) {
  const displayUsers = expanded ? users : users.slice(0, 3);
  const remaining = users.length - displayUsers.length;

  if (!expanded) {
    return (
      <div className="flex items-center gap-1.5 bg-dark-800/50 rounded-lg px-2.5 py-1.5">
        <Users className="w-3.5 h-3.5 text-dark-400" />
        <span className="text-xs text-dark-400">{users.length} 人在线</span>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-1.5 mb-3">
        <Users className="w-4 h-4 text-dark-500" />
        <h3 className="text-xs font-medium text-dark-500 uppercase tracking-wider">
          在线用户 ({users.length})
        </h3>
      </div>

      <div className="space-y-1.5">
        {users.map((user) => (
          <div
            key={user.socketId}
            className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-dark-800/30"
          >
            <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
            <span className={`text-sm truncate ${user.nickname === currentNickname ? 'text-indigo-400' : 'text-dark-300'}`}>
              {user.nickname}
              {user.nickname === currentNickname && (
                <span className="text-dark-500 text-xs ml-1">(你)</span>
              )}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
