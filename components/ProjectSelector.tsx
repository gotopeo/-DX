"use client";

import { useRef, useState } from "react";
import {
  ProjectInfo,
  createEmptyProject,
  deleteProject,
  exportProjectsJson,
  importProjectsJson,
  saveProject,
  setActiveProjectId,
} from "@/lib/projects";

type Props = {
  projects: ProjectInfo[];
  activeId: string | null;
  onProjectsChange: (projects: ProjectInfo[]) => void;
  onActiveChange: (id: string | null) => void;
};

export default function ProjectSelector({
  projects,
  activeId,
  onProjectsChange,
  onActiveChange,
}: Props) {
  const [newName, setNewName] = useState("");
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refresh = () => {
    // parent tracks the list, rebroadcast from localStorage
    import("@/lib/projects").then((m) => {
      onProjectsChange(m.loadProjects());
      onActiveChange(m.loadActiveProjectId());
    });
  };

  const handleCreate = () => {
    const name = newName.trim() || `案件 ${new Date().toLocaleDateString("ja-JP")}`;
    const project = createEmptyProject(name);
    saveProject(project);
    setActiveProjectId(project.id);
    setNewName("");
    refresh();
  };

  const handleSelect = (id: string) => {
    setActiveProjectId(id);
    onActiveChange(id);
  };

  const handleDelete = (id: string) => {
    if (!confirm("この案件を削除しますか？ この操作は取り消せません。")) return;
    deleteProject(id);
    refresh();
  };

  const handleStartRename = (p: ProjectInfo) => {
    setRenameId(p.id);
    setRenameValue(p.name);
  };

  const handleCommitRename = () => {
    if (!renameId) return;
    const project = projects.find((p) => p.id === renameId);
    if (project) {
      saveProject({ ...project, name: renameValue.trim() || project.name });
    }
    setRenameId(null);
    setRenameValue("");
    refresh();
  };

  const handleExport = () => {
    const json = exportProjectsJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sekou-taisei-projects-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = async (file: File) => {
    try {
      const text = await file.text();
      const { added, skipped } = importProjectsJson(text);
      alert(`取り込み完了: 追加 ${added} 件 / スキップ ${skipped} 件`);
      refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "取り込みに失敗しました");
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-800">案件を選択</h3>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="text-xs text-gray-600 border border-gray-300 rounded px-2 py-1 hover:bg-gray-50"
          >
            エクスポート
          </button>
          <label className="text-xs text-gray-600 border border-gray-300 rounded px-2 py-1 hover:bg-gray-50 cursor-pointer">
            インポート
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImport(f);
              }}
            />
          </label>
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="text-xs text-gray-500 mb-3">
          まだ案件がありません。下のフォームから最初の案件を作成してください。
        </div>
      ) : (
        <ul className="space-y-1 mb-3 max-h-60 overflow-y-auto">
          {projects.map((p) => (
            <li
              key={p.id}
              className={`flex items-center gap-2 rounded px-2 py-2 border text-sm ${
                p.id === activeId
                  ? "bg-blue-50 border-blue-400"
                  : "bg-white border-gray-200 hover:bg-gray-50"
              }`}
            >
              <input
                type="radio"
                name="active-project"
                checked={p.id === activeId}
                onChange={() => handleSelect(p.id)}
                className="cursor-pointer"
              />
              <div className="flex-1 min-w-0">
                {renameId === p.id ? (
                  <input
                    autoFocus
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onBlur={handleCommitRename}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleCommitRename();
                      if (e.key === "Escape") setRenameId(null);
                    }}
                    className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSelect(p.id)}
                    className="text-left w-full"
                  >
                    <div className="font-medium text-gray-800 truncate">{p.name}</div>
                    <div className="text-[10px] text-gray-500">
                      更新: {new Date(p.updatedAt).toLocaleString("ja-JP")}
                    </div>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleStartRename(p)}
                className="text-xs text-gray-500 hover:text-gray-800"
              >
                改名
              </button>
              <button
                type="button"
                onClick={() => handleDelete(p.id)}
                className="text-xs text-red-500 hover:text-red-700"
              >
                削除
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex gap-2 pt-3 border-t border-gray-100">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="新規案件名（例: R7 伊勢小俣松阪線側溝整備）"
          className="flex-1 border border-gray-300 rounded px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={handleCreate}
          className="bg-blue-900 text-white px-4 py-2 rounded text-sm font-medium hover:bg-blue-800"
        >
          案件を追加
        </button>
      </div>
    </div>
  );
}
