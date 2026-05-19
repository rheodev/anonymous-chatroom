import { useState } from 'react';
import { FileText, Download, Image as ImageIcon } from 'lucide-react';

function formatTime(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}

function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function FileMessage({ message }) {
  const [downloaded, setDownloaded] = useState(false);

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = message.content;
    link.download = message.fileName || 'download';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setDownloaded(true);
  };

  return (
    <div className="flex items-center gap-3 p-3 bg-dark-800/80 rounded-lg border border-dark-700/50">
      <div className="w-10 h-10 bg-indigo-600/20 rounded-lg flex items-center justify-center shrink-0">
        <FileText className="w-5 h-5 text-indigo-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-white truncate">{message.fileName}</p>
        <p className="text-xs text-dark-500">{formatFileSize(message.fileSize || 0)}</p>
      </div>
      <button
        onClick={handleDownload}
        className="p-2 hover:bg-dark-700 rounded-lg transition-all shrink-0"
        title="下载文件"
      >
        <Download className={`w-4 h-4 ${downloaded ? 'text-emerald-400' : 'text-dark-400'}`} />
      </button>
    </div>
  );
}

function ImageMessage({ message }) {
  const [showFull, setShowFull] = useState(false);

  return (
    <>
      <div className="relative group">
        <img
          src={message.content}
          alt="图片"
          className="max-w-[280px] max-h-[200px] rounded-lg object-cover cursor-pointer hover:opacity-90 transition-all"
          onClick={() => setShowFull(true)}
        />
        <div className="absolute bottom-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <a
            href={message.content}
            download={message.fileName || 'image'}
            className="p-1.5 bg-dark-900/80 rounded-lg text-white hover:bg-dark-800"
          >
            <Download className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {showFull && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={() => setShowFull(false)}
        >
          <img
            src={message.content}
            alt="大图"
            className="max-w-full max-h-full rounded-lg"
          />
        </div>
      )}
    </>
  );
}

export default function MessageBubble({ message, showSender, grouped }) {
  if (message.type === 'system') {
    return (
      <div className="flex justify-center my-3">
        <span className="text-xs text-dark-500 bg-dark-800/50 px-3 py-1.5 rounded-full">
          {message.content}
        </span>
      </div>
    );
  }

  const isMine = message.isMine;

  return (
    <div className={`flex ${isMine ? 'justify-end' : 'justify-start'} ${grouped ? 'mt-0.5' : 'mt-3'}`}>
      <div className={`max-w-[80%] ${isMine ? 'items-end' : 'items-start'}`}>
        {!isMine && showSender && (
          <p className="text-xs text-dark-500 mb-1 ml-1">{message.sender}</p>
        )}

        <div className={`relative ${isMine ? 'bg-indigo-600' : 'bg-dark-700'} rounded-2xl overflow-hidden`}>
          {message.type === 'text' && (
            <p className={`px-3.5 py-2 text-sm ${isMine ? 'text-white' : 'text-dark-100'} whitespace-pre-wrap break-words`}>
              {message.content}
            </p>
          )}

          {message.type === 'image' && (
            <div className="p-1">
              <ImageMessage message={message} />
            </div>
          )}

          {message.type === 'file' && (
            <div className="p-1.5">
              <FileMessage message={message} />
            </div>
          )}
        </div>

        <p className={`text-[10px] text-dark-600 mt-0.5 ${isMine ? 'text-right mr-1' : 'ml-1'}`}>
          {formatTime(message.timestamp)}
        </p>
      </div>
    </div>
  );
}
