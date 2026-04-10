"use client";

import { useState, useCallback, useRef } from "react";

type Props = {
  onFilesSelected: (files: File[]) => void;
  isLoading: boolean;
};

const ACCEPTED_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const ACCEPTED_EXTENSIONS = ".pdf,.jpg,.jpeg,.png,.webp";

export default function FileUpload({ onFilesSelected, isLoading }: Props) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback((newFiles: File[]) => {
    const valid = newFiles.filter((f) => ACCEPTED_TYPES.includes(f.type));
    setSelectedFiles((prev) => {
      const existing = new Set(prev.map((f) => f.name + f.size));
      const deduped = valid.filter((f) => !existing.has(f.name + f.size));
      return [...prev, ...deduped];
    });
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      addFiles(Array.from(e.dataTransfer.files));
    },
    [addFiles]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => setIsDragging(false), []);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) {
        addFiles(Array.from(e.target.files));
      }
    },
    [addFiles]
  );

  const removeFile = useCallback((index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleSubmit = useCallback(() => {
    if (selectedFiles.length > 0) {
      onFilesSelected(selectedFiles);
    }
  }, [selectedFiles, onFilesSelected]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-1">
          書類をアップロード
        </h2>
        <p className="text-sm text-gray-500 mb-4">
          注文書・請負契約書・建設業許可証などをアップロードしてください。複数ファイル対応。
        </p>

        {/* Drop zone */}
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => inputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
            isDragging
              ? "border-blue-500 bg-blue-50"
              : "border-gray-300 hover:border-blue-400 hover:bg-gray-50"
          }`}
        >
          <div className="text-4xl mb-3">📄</div>
          <p className="text-gray-600 font-medium">
            ここにファイルをドロップ
          </p>
          <p className="text-gray-400 text-sm mt-1">
            または クリックしてファイルを選択
          </p>
          <p className="text-gray-400 text-xs mt-2">
            対応形式: PDF、JPG、PNG、WebP
          </p>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={ACCEPTED_EXTENSIONS}
            onChange={handleChange}
            className="hidden"
          />
        </div>

        {/* Supported document types */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
          {["注文書", "請負契約書", "建設業許可証", "労災保険書類"].map((doc) => (
            <div
              key={doc}
              className="text-center py-2 px-3 bg-blue-50 rounded-lg text-blue-800 text-xs font-medium"
            >
              {doc}
            </div>
          ))}
        </div>
      </div>

      {/* Selected files list */}
      {selectedFiles.length > 0 && (
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">
            選択中のファイル ({selectedFiles.length}件)
          </h3>
          <ul className="space-y-2">
            {selectedFiles.map((file, i) => (
              <li
                key={i}
                className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-lg">
                    {file.type === "application/pdf" ? "📑" : "🖼️"}
                  </span>
                  <span className="text-sm text-gray-700 truncate">
                    {file.name}
                  </span>
                  <span className="text-xs text-gray-400 shrink-0">
                    ({(file.size / 1024).toFixed(0)} KB)
                  </span>
                </div>
                <button
                  onClick={() => removeFile(i)}
                  className="text-gray-400 hover:text-red-500 ml-2 shrink-0 text-lg leading-none"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>

          <button
            onClick={handleSubmit}
            disabled={isLoading}
            className="mt-4 w-full bg-blue-900 text-white py-3 rounded-lg font-medium hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                AIが書類を解析中...
              </>
            ) : (
              "書類を解析して情報を抽出する"
            )}
          </button>
        </div>
      )}
    </div>
  );
}
