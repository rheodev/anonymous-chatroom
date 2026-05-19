import MessageBubble from './MessageBubble';

export default function MessageList({ messages }) {
  if (messages.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-dark-500 text-sm">还没有消息</p>
        <p className="text-dark-600 text-xs mt-1">发送第一条消息开始聊天</p>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {messages.map((msg, index) => {
        const prevMsg = messages[index - 1];
        const showSender = msg.type !== 'system' && (!prevMsg || prevMsg.sender !== msg.sender);
        const sameAsPrev = prevMsg && prevMsg.type === msg.type && prevMsg.sender === msg.sender;

        return (
          <MessageBubble
            key={msg.id}
            message={msg}
            showSender={showSender}
            grouped={sameAsPrev && !showSender}
          />
        );
      })}
    </div>
  );
}
