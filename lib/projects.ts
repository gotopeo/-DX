// 案件（プロジェクト）ごとの情報を複数保存・切替できるようにする。
// 会社プロフィール（固定）は lib/companyProfile.ts 側に分離。

import type { CompanyProfile } from "./companyProfile";

export type Assignment = "専任" | "非専任" | "";

export type ProjectInfo = {
  id: string;
  name: string; // ユーザーが付けた表示名（例: R7 伊勢小俣松阪線側溝整備）
  createdAt: number;
  updatedAt: number;

  // 工事情報
  project_name: string;
  project_content: string;
  project_location: string;

  // 発注者
  client_name: string;
  client_address: string;
  client_supervisor_name: string;

  // 現場
  prime_site_name: string;
  prime_site_id: string;

  // 契約
  prime_contract_period_start: string;
  prime_contract_period_end: string;
  prime_contract_date: string;

  // 元請 監督員・代理人・技術者
  prime_supervisor_name: string;
  prime_site_manager_name: string;
  prime_chief_engineer_name: string;
  prime_chief_engineer_qualification: string;
  prime_chief_engineer_assignment: Assignment;
};

const EMPTY_PROJECT_DATA: Omit<ProjectInfo, "id" | "name" | "createdAt" | "updatedAt"> = {
  project_name: "",
  project_content: "",
  project_location: "",
  client_name: "",
  client_address: "",
  client_supervisor_name: "",
  prime_site_name: "",
  prime_site_id: "",
  prime_contract_period_start: "",
  prime_contract_period_end: "",
  prime_contract_date: "",
  prime_supervisor_name: "",
  prime_site_manager_name: "",
  prime_chief_engineer_name: "",
  prime_chief_engineer_qualification: "",
  prime_chief_engineer_assignment: "",
};

export function createEmptyProject(name: string): ProjectInfo {
  const now = Date.now();
  return {
    id: `p_${now}_${Math.random().toString(36).slice(2, 8)}`,
    name: name || `案件 ${new Date(now).toLocaleDateString("ja-JP")}`,
    createdAt: now,
    updatedAt: now,
    ...EMPTY_PROJECT_DATA,
  };
}

type ProjectsStore = {
  projects: ProjectInfo[];
  activeId: string | null;
};

const STORAGE_KEY = "sekou-taisei-projects";
const LEGACY_KEY = "sekou-taisei-prime-profile";

function readStore(): ProjectsStore {
  if (typeof window === "undefined") return { projects: [], activeId: null };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ProjectsStore;
      if (Array.isArray(parsed.projects)) return parsed;
    }
    // 旧 PrimeProfile からのマイグレーション:
    // 案件固有フィールドを1件の案件として引き上げる。
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const p = JSON.parse(legacy) as Partial<CompanyProfile & ProjectInfo>;
      const seed = createEmptyProject("移行した案件");
      const migrated: ProjectInfo = {
        ...seed,
        project_name: p.project_name ?? "",
        project_content: p.project_content ?? "",
        project_location: p.project_location ?? "",
        client_name: p.client_name ?? "",
        client_address: p.client_address ?? "",
        client_supervisor_name: p.client_supervisor_name ?? "",
        prime_site_name: p.prime_site_name ?? "",
        prime_site_id: p.prime_site_id ?? "",
        prime_contract_period_start: p.prime_contract_period_start ?? "",
        prime_contract_period_end: p.prime_contract_period_end ?? "",
        prime_contract_date: p.prime_contract_date ?? "",
        prime_supervisor_name: p.prime_supervisor_name ?? "",
        prime_site_manager_name: p.prime_site_manager_name ?? "",
        prime_chief_engineer_name: p.prime_chief_engineer_name ?? "",
        prime_chief_engineer_qualification:
          p.prime_chief_engineer_qualification ?? "",
        prime_chief_engineer_assignment:
          (p.prime_chief_engineer_assignment as Assignment) ?? "",
      };
      const store: ProjectsStore = {
        projects: [migrated],
        activeId: migrated.id,
      };
      writeStore(store);
      return store;
    }
  } catch {
    // fallthrough
  }
  return { projects: [], activeId: null };
}

function writeStore(store: ProjectsStore): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function loadProjects(): ProjectInfo[] {
  return readStore().projects;
}

export function loadActiveProjectId(): string | null {
  return readStore().activeId;
}

export function setActiveProjectId(id: string | null): void {
  const store = readStore();
  store.activeId = id;
  writeStore(store);
}

export function saveProject(project: ProjectInfo): void {
  const store = readStore();
  const idx = store.projects.findIndex((p) => p.id === project.id);
  const updated = { ...project, updatedAt: Date.now() };
  if (idx === -1) store.projects.push(updated);
  else store.projects[idx] = updated;
  writeStore(store);
}

export function deleteProject(id: string): void {
  const store = readStore();
  store.projects = store.projects.filter((p) => p.id !== id);
  if (store.activeId === id) {
    store.activeId = store.projects[0]?.id ?? null;
  }
  writeStore(store);
}

export function exportProjectsJson(): string {
  const store = readStore();
  return JSON.stringify(store, null, 2);
}

export function importProjectsJson(json: string): {
  added: number;
  skipped: number;
} {
  const parsed = JSON.parse(json) as ProjectsStore;
  if (!parsed || !Array.isArray(parsed.projects)) {
    throw new Error("プロジェクトファイルの形式が正しくありません");
  }
  const store = readStore();
  const existingIds = new Set(store.projects.map((p) => p.id));
  let added = 0;
  let skipped = 0;
  for (const p of parsed.projects) {
    if (!p?.id || existingIds.has(p.id)) {
      skipped++;
      continue;
    }
    store.projects.push(p);
    added++;
  }
  if (!store.activeId && store.projects.length > 0) {
    store.activeId = store.projects[0].id;
  }
  writeStore(store);
  return { added, skipped };
}
