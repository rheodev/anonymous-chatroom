import { useState, useRef, useCallback } from 'react';
import { Send, Image, Paperclip, X } from 'lucide-react';

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MAX_FILE_SIZE = 50 * 1024 * 1024;

export default function MessageInput({ onSendMessage, onSendFile, disabled }) {
  const [text, setText] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  const handleSend = async () => {
    if (disabled) return;

    if (selectedFile) {
      const isImage = selectedFile.type.startsWith('image/');
      clearSelection();
      try {
        await onSendFile(selectedFile, isImage ? 'image' : 'file');
      } catch (err) {
        console.error('发送文件失败:', err);
      }
      return;
    }

    const trimmed = text.trim();
    if (!trimmed) return;

    // 先清空输入框，再发送消息（即时反馈）
    setText('');
    inputRef.current?.focus();

    try {
      await onSendMessage(trimmed);
    } catch (err) {
      console.error('发送消息失败:', err);
      // 发送失败时恢复文本
      setText(trimmed);
    }
  };

  const clearSelection = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = (file) => {
    if (!file) return;

    const isImage = file.type.startsWith('image/');
    const maxSize = isImage ? MAX_IMAGE_SIZE : MAX_FILE_SIZE;

    if (file.size > maxSize) {
      alert(`文件过大，${isImage ? '图片' : '文件'}最大 ${maxSize / 1024 / 1024}MB`);
      return;
    }

    setSelectedFile(file);
    if (isImage) {
      const reader = new FileReader();
      reader.onload = (e) => setPreviewUrl(e.target.result);
      reader.readAsDataURL(file);
    }
  };

  const onFileInputChange = (e) => {
    handleFileSelect(e.target.files[0]);
  };

  const onImageClick = () => {
    fileInputRef.current?.click();
  };

  const onFileClick = () => {
    fileInputRef.current?.click();
  };

  const handlePaste = useCallback((e) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          handleFileSelect(file);
          return;
        }
      }
    }
  }, []);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    handleFileSelect(file);
  };

  return (
    <div className="border-t border-dark-800 bg-dark-900/50 backdrop-blur p-4">
      <input
        ref={fileInputRef}
        type="file"
        onChange={onFileInputChange}
        className="hidden"
        accept="image/*,application/*,text/*"
      />

      {selectedFile && (
        <div className="mb-3 p-3 bg-dark-800/50 rounded-xl border border-dark-700/50">
          <div className="flex items-center gap-3">
            {previewUrl ? (
              <img src={previewUrl} alt="预览" className="w-12 h-12 rounded-lg object-cover" />
            ) : (
              <div className="w-12 h-12 bg-dark-700 rounded-lg flex items-center justify-center">
                <Paperclip className="w-5 h-5 text-dark-400" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm text-white truncate">{selectedFile.name}</p>
              <p className="text-xs text-dark-500">{(selectedFile.size / 1024).toFixed(1)} KB</p>
            </div>
            <button
              onClick={clearSelection}
              className="p-1.5 hover:bg-dark-700 rounded-lg transition-all"
            >
              <X className="w-4 h-4 text-dark-400" />
            </button>
          </div>
        </div>
      )}

      <div
        className={`relative rounded-2xl border ${isDragging ? 'border-indigo-500 bg-indigo-600/10' : 'border-dark-700 bg-dark-800'} transition-all`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {isDragging && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-indigo-400 text-sm font-medium">释放文件以上传</span>
          </div>
        )}

        <div className={`flex items-end gap-2 p-3 ${isDragging ? 'opacity-50' : ''}`}>
          <div className="flex gap-1">
            <button
              onClick={onImageClick}
              disabled={disabled}
              className="p-2 text-dark-400 hover:text-dark-200 hover:bg-dark-700 rounded-lg transition-all disabled:opacity-50"
            >
              <Image className="w-5 h-5" />
            </button>
            <button
              onClick={onFileClick}
              disabled={disabled}
              className="p-2 text-dark-400 hover:text-dark-200 hover:bg-dark-700 rounded-lg transition-all disabled:opacity-50"
            >
              <Paperclip className="w-5 h-5" />
            </button>
          </div>

          <textarea
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={disabled ? '未连接' : '输入消息...'}
            disabled={disabled || selectedFile !== null}
            rows={1}
            className="flex-1 bg-transparent text-sm text-white placeholder-dark-500 resize-none focus:outline-none py-2 max-h-32 min-h-[40px]"
            style={{ height: 'auto', minHeight: '40px' }}
          />

          <button
            onClick={handleSend}
            disabled={disabled || (!text.trim() && !selectedFile)}
            className="p-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-dark-700 text-white rounded-xl transition-all disabled:opacity-50"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>

      <p className="text-[10px] text-dark-600 mt-2 px-1">
        按 Enter 发送，Shift+Enter 换行 · 支持拖拽/粘贴图片
      </p>
    </div>
  );
}
