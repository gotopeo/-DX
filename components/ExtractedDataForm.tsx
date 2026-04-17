"use client";

import { useMemo } from "react";
import type { ExtractedData } from "./MainApp";
import {
  CompanyProfile,
  DEFAULT_COMPANY_PROFILE,
  saveCompanyProfile,
} from "@/lib/companyProfile";
import type { ProjectInfo } from "@/lib/projects";

type Props = {
  data: ExtractedData;
  onChange: (data: ExtractedData) => void;
  onGeneratePDF: () => void;
  onGenerateXlsx: () => void;
  isGeneratingXlsx: boolean;
  onBack: () => void;
  company: CompanyProfile;
  onCompanyChange: (c: CompanyProfile) => void;
  project: ProjectInfo;
  onProjectChange: (p: ProjectInfo) => void;
};

type FieldSource = "ocr" | "manual";

type FieldConfig<T> = {
  key: keyof T;
  label: string;
  placeholder?: string;
  wide?: boolean;
  source: FieldSource;
};

type RadioConfig<T> = {
  key: keyof T;
  label: string;
  options: string[];
  source: FieldSource;
};

// ==== 下請（OCR 対象）フィールド定義 ====
const SUB_SECTIONS: {
  title: string;
  fields?: FieldConfig<ExtractedData>[];
  radios?: RadioConfig<ExtractedData>[];
}[] = [
  {
    title: "下請業者 基本情報",
    fields: [
      { key: "sub_company_name", label: "商号又は名称", wide: true, source: "ocr" },
      { key: "sub_company_address", label: "住所", wide: true, source: "ocr" },
      { key: "sub_company_representative", label: "代表者名", source: "ocr" },
    ],
  },
  {
    title: "下請契約 / 担当工事",
    fields: [
      { key: "sub_work_content", label: "担当工事内容", wide: true, source: "ocr" },
      { key: "sub_contract_date", label: "契約日", placeholder: "例: 令和8年2月20日", source: "ocr" },
      { key: "sub_contract_period_start", label: "工期（自）", placeholder: "例: 令和8年3月23日", source: "ocr" },
      { key: "sub_contract_period_end", label: "工期（至）", placeholder: "例: 令和8年8月10日", source: "ocr" },
    ],
  },
  {
    title: "建設業許可",
    fields: [
      { key: "sub_license_type", label: "許可業種", wide: true, placeholder: "例: とび・土工工事業", source: "ocr" },
      { key: "sub_license_number", label: "許可番号", placeholder: "例: 4 第 15531号", source: "ocr" },
      { key: "sub_license_expiry", label: "許可有効期限", placeholder: "例: 令和8年3月31日", source: "ocr" },
    ],
    radios: [
      { key: "sub_license_minister_gov", label: "許可区分 (大臣/知事)", options: ["大臣", "知事"], source: "ocr" },
      { key: "sub_license_class", label: "許可区分 (特定/一般)", options: ["特定", "一般"], source: "ocr" },
    ],
  },
  {
    title: "社会保険加入状況",
    fields: [
      { key: "sub_health_branch", label: "健康保険 事業所整理記号等", source: "manual" },
      { key: "sub_pension_branch", label: "厚生年金 事業所整理記号等", source: "manual" },
      { key: "sub_employment_number", label: "雇用保険番号", source: "manual" },
    ],
    radios: [
      { key: "sub_health_insurance", label: "健康保険", options: ["加入", "未加入", "適用除外"], source: "ocr" },
      { key: "sub_pension_insurance", label: "厚生年金保険", options: ["加入", "未加入", "適用除外"], source: "ocr" },
      { key: "sub_employment_insurance", label: "雇用保険", options: ["加入", "未加入", "適用除外"], source: "ocr" },
    ],
  },
  {
    title: "技術者・現場代理人",
    fields: [
      { key: "sub_site_manager_name", label: "現場代理人氏名", source: "ocr" },
      { key: "sub_chief_engineer_name", label: "主任技術者氏名", source: "ocr" },
      { key: "sub_chief_engineer_qualification", label: "主任技術者 資格内容", wide: true, source: "ocr" },
      { key: "sub_specialist_engineer_name", label: "専門技術者氏名", source: "manual" },
      { key: "sub_safety_officer_name", label: "安全衛生責任者氏名", source: "manual" },
      { key: "sub_safety_supervisor_name", label: "安全衛生推進者氏名", source: "manual" },
      { key: "sub_employment_manager_name", label: "雇用管理責任者氏名", source: "manual" },
    ],
    radios: [
      { key: "sub_chief_engineer_assignment", label: "主任技術者の専任/非専任", options: ["専任", "非専任"], source: "manual" },
    ],
  },
];

// ==== 自社（会社固定）フィールド定義 ====
const COMPANY_SECTIONS: {
  title: string;
  fields?: FieldConfig<CompanyProfile>[];
  radios?: RadioConfig<CompanyProfile>[];
}[] = [
  {
    title: "会社情報",
    fields: [
      { key: "prime_company_name", label: "商号又は名称", wide: true, source: "manual" },
      { key: "prime_company_id", label: "事業者ID", source: "manual" },
      { key: "prime_company_address", label: "住所", wide: true, source: "manual" },
      { key: "prime_company_representative", label: "代表者名", source: "manual" },
    ],
  },
  {
    title: "建設業許可",
    fields: [
      { key: "prime_license_type", label: "許可業種", wide: true, source: "manual" },
      { key: "prime_license_number", label: "許可番号", source: "manual" },
      { key: "prime_license_expiry", label: "許可有効期限", source: "manual" },
    ],
    radios: [
      { key: "prime_license_minister_gov", label: "許可区分 (大臣/知事)", options: ["大臣", "知事"], source: "manual" },
      { key: "prime_license_class", label: "許可区分 (特定/一般)", options: ["特定", "一般"], source: "manual" },
    ],
  },
  {
    title: "社会保険",
    fields: [
      { key: "prime_health_branch", label: "健康保険 事業所整理記号", source: "manual" },
      { key: "prime_pension_branch", label: "厚生年金 事業所整理記号", source: "manual" },
      { key: "prime_employment_number", label: "雇用保険番号", source: "manual" },
    ],
    radios: [
      { key: "prime_health_insurance", label: "健康保険", options: ["加入", "未加入", "適用除外"], source: "manual" },
      { key: "prime_pension_insurance", label: "厚生年金保険", options: ["加入", "未加入", "適用除外"], source: "manual" },
      { key: "prime_employment_insurance", label: "雇用保険", options: ["加入", "未加入", "適用除外"], source: "manual" },
    ],
  },
];

// ==== 案件情報フィールド定義 ====
const PROJECT_SECTIONS: {
  title: string;
  fields?: FieldConfig<ProjectInfo>[];
  radios?: RadioConfig<ProjectInfo>[];
}[] = [
  {
    title: "工事情報",
    fields: [
      { key: "project_name", label: "工事名称", wide: true, source: "ocr" },
      { key: "project_content", label: "工事内容", wide: true, source: "ocr" },
      { key: "project_location", label: "工事場所", wide: true, source: "ocr" },
    ],
  },
  {
    title: "発注者",
    fields: [
      { key: "client_name", label: "発注者名", wide: true, source: "manual" },
      { key: "client_address", label: "発注者住所", wide: true, source: "manual" },
      { key: "client_supervisor_name", label: "発注者の監督員名", source: "manual" },
    ],
  },
  {
    title: "現場・契約",
    fields: [
      { key: "prime_site_name", label: "事業所名", wide: true, source: "manual" },
      { key: "prime_site_id", label: "現場ID", source: "manual" },
      { key: "prime_contract_period_start", label: "元請工期（自）", source: "manual" },
      { key: "prime_contract_period_end", label: "元請工期（至）", source: "manual" },
      { key: "prime_contract_date", label: "元請契約日", source: "manual" },
    ],
  },
  {
    title: "元請 技術者・代理人",
    fields: [
      { key: "prime_supervisor_name", label: "元請 監督員名", source: "manual" },
      { key: "prime_site_manager_name", label: "現場代理人氏名", source: "manual" },
      { key: "prime_chief_engineer_name", label: "監理/主任技術者氏名", source: "manual" },
      { key: "prime_chief_engineer_qualification", label: "技術者 資格内容", wide: true, source: "manual" },
    ],
    radios: [
      { key: "prime_chief_engineer_assignment", label: "技術者の専任/非専任", options: ["専任", "非専任"], source: "manual" },
    ],
  },
];

export default function ExtractedDataForm({
  data,
  onChange,
  onGeneratePDF,
  onGenerateXlsx,
  isGeneratingXlsx,
  onBack,
  company,
  onCompanyChange,
  project,
  onProjectChange,
}: Props) {
  const handleSubChange = (key: keyof ExtractedData, value: string) => {
    onChange({ ...data, [key]: value } as ExtractedData);
  };

  const handleCompanyChange = (key: keyof CompanyProfile, value: string) => {
    const next = { ...company, [key]: value } as CompanyProfile;
    onCompanyChange(next);
    saveCompanyProfile(next);
  };

  const handleProjectChange = (key: keyof ProjectInfo, value: string) => {
    onProjectChange({ ...project, [key]: value } as ProjectInfo);
  };

  const manualMissingCount = useMemo(() => {
    let n = 0;
    for (const sec of SUB_SECTIONS) {
      for (const f of sec.fields ?? []) {
        if (f.source === "manual" && !(data[f.key] as string)) n++;
      }
      for (const r of sec.radios ?? []) {
        if (r.source === "manual" && !(data[r.key] as string)) n++;
      }
    }
    return n;
  }, [data]);

  return (
    <div className="space-y-4">
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800 space-y-1">
        <div className="font-semibold">
          案件: <span className="text-amber-900">{project.name}</span>
        </div>
        <div>
          <span className="inline-block bg-yellow-200 text-yellow-900 text-xs font-bold px-2 py-0.5 rounded mr-1">
            手入力
          </span>
          バッジ付きの欄は OCR では埋まらない項目です（現在 {manualMissingCount} 件未入力）。
        </div>
        <div className="text-xs text-amber-700">
          ※「大臣/知事」「特定/一般」「加入/未加入/適用除外」「専任/非専任」は選択語を赤字太字で強調します。〇は Excel の図形機能で手動追加してください。
        </div>
      </div>

      {/* 下請データ */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-sm text-blue-900 font-semibold">
        【下請負人】アップロード書類から抽出された内容
      </div>
      {SUB_SECTIONS.map((section) => (
        <SectionBlock
          key={section.title}
          title={section.title}
          fields={
            section.fields as unknown as FieldConfig<Record<string, string>>[]
          }
          radios={
            section.radios as unknown as RadioConfig<Record<string, string>>[]
          }
          values={data as unknown as Record<string, string>}
          onChange={(k, v) => handleSubChange(k as keyof ExtractedData, v)}
        />
      ))}

      {/* 案件情報 */}
      <details open className="bg-white rounded-xl border border-blue-300">
        <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-blue-900 select-none">
          【案件情報】{project.name}（案件ごとに保存されます）
        </summary>
        <div className="p-4 space-y-4">
          {PROJECT_SECTIONS.map((section) => (
            <SectionBlock
              key={section.title}
              title={section.title}
              fields={
                section.fields as unknown as FieldConfig<Record<string, string>>[]
              }
              radios={
                section.radios as unknown as RadioConfig<Record<string, string>>[]
              }
              values={project as unknown as Record<string, string>}
              onChange={(k, v) => handleProjectChange(k as keyof ProjectInfo, v)}
            />
          ))}
        </div>
      </details>

      {/* 会社情報 (自社固定) */}
      <details className="bg-gray-50 rounded-xl border border-gray-200">
        <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-gray-700 select-none">
          【自社情報】会社プロフィール（一度入力すれば以降は自動で使われます）
        </summary>
        <div className="p-4 space-y-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onCompanyChange(DEFAULT_COMPANY_PROFILE);
                saveCompanyProfile(DEFAULT_COMPANY_PROFILE);
              }}
              className="text-xs text-gray-500 underline"
            >
              会社情報をリセット
            </button>
          </div>
          {COMPANY_SECTIONS.map((section) => (
            <SectionBlock
              key={section.title}
              title={section.title}
              fields={
                section.fields as unknown as FieldConfig<Record<string, string>>[]
              }
              radios={
                section.radios as unknown as RadioConfig<Record<string, string>>[]
              }
              values={company as unknown as Record<string, string>}
              onChange={(k, v) => handleCompanyChange(k as keyof CompanyProfile, v)}
            />
          ))}
        </div>
      </details>

      {/* Action buttons */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={onBack}
          className="px-6 py-3 border border-gray-300 text-gray-600 rounded-lg font-medium hover:bg-gray-50 transition-colors"
        >
          戻る
        </button>
        <button
          onClick={onGenerateXlsx}
          disabled={isGeneratingXlsx}
          className="flex-1 bg-green-700 text-white py-3 rounded-lg font-medium hover:bg-green-800 transition-colors text-center disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isGeneratingXlsx ? "生成中..." : "Excel（三重県様式）をダウンロード"}
        </button>
        <button
          onClick={onGeneratePDF}
          className="flex-1 bg-blue-900 text-white py-3 rounded-lg font-medium hover:bg-blue-800 transition-colors text-center"
        >
          PDFプレビュー / 印刷
        </button>
      </div>
    </div>
  );
}

function SectionBlock<T extends Record<string, string>>({
  title,
  fields,
  radios,
  values,
  onChange,
}: {
  title: string;
  fields?: FieldConfig<T>[];
  radios?: RadioConfig<T>[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
}) {
  return (
    <div className="bg-white rounded-xl shadow p-6">
      <h3 className="text-base font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-100">
        {title}
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {fields?.map(({ key, label, placeholder, wide, source }) => {
          const k = key as string;
          const v = values[k] || "";
          const manualEmpty = source === "manual" && !v;
          return (
            <div key={k} className={wide ? "sm:col-span-2" : ""}>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                <span className={source === "manual" ? "font-bold text-gray-800" : ""}>
                  {label}
                </span>
                {source === "manual" && (
                  <span className="ml-2 inline-block bg-yellow-200 text-yellow-900 text-[10px] font-bold px-1.5 py-0.5 rounded">
                    手入力
                  </span>
                )}
              </label>
              <input
                type="text"
                value={v}
                onChange={(e) => onChange(k, e.target.value)}
                placeholder={placeholder || label}
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder-gray-300 ${
                  manualEmpty
                    ? "border-yellow-400 bg-yellow-50 text-gray-800 font-semibold"
                    : source === "manual"
                    ? "border-gray-200 text-gray-800 font-semibold"
                    : "border-gray-200 text-gray-800"
                }`}
              />
            </div>
          );
        })}

        {radios?.map(({ key, label, options, source }) => {
          const k = key as string;
          const current = values[k] || "";
          return (
            <div key={k} className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-600 mb-2">
                <span className={source === "manual" ? "font-bold text-gray-800" : ""}>
                  {label}
                </span>
                {source === "manual" && (
                  <span className="ml-2 inline-block bg-yellow-200 text-yellow-900 text-[10px] font-bold px-1.5 py-0.5 rounded">
                    手入力
                  </span>
                )}
              </label>
              <div className="flex flex-wrap gap-2">
                {options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => onChange(k, current === opt ? "" : opt)}
                    className={`px-4 py-2 text-sm rounded-lg border transition-colors ${
                      current === opt
                        ? "bg-blue-900 text-white border-blue-900"
                        : "bg-white text-gray-700 border-gray-300 hover:border-blue-400"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
                {current && (
                  <button
                    type="button"
                    onClick={() => onChange(k, "")}
                    className="px-3 py-2 text-xs text-gray-500 underline"
                  >
                    クリア
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
