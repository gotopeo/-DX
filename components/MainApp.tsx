"use client";

import { useState, useCallback, useEffect } from "react";
import FileUpload from "./FileUpload";
import ExtractedDataForm from "./ExtractedDataForm";
import ProjectSelector from "./ProjectSelector";
import { generatePDF } from "@/lib/generatePDF";
import { generateXlsx } from "@/lib/generateXlsx";
import {
  CompanyProfile,
  DEFAULT_COMPANY_PROFILE,
  loadCompanyProfile,
} from "@/lib/companyProfile";
import {
  ProjectInfo,
  loadActiveProjectId,
  loadProjects,
  saveProject,
} from "@/lib/projects";

export type RadioMinisterGov = "大臣" | "知事" | "";
export type RadioContractClass = "特定" | "一般" | "";
export type RadioInsurance = "加入" | "未加入" | "適用除外" | "";
export type RadioAssignment = "専任" | "非専任" | "";

export type SubcontractorData = {
  sub_company_name: string;
  sub_company_address: string;
  sub_company_representative: string;
  sub_contract_date: string;
  sub_contract_period_start: string;
  sub_contract_period_end: string;
  sub_work_content: string;
  sub_license_type: string;
  sub_license_number: string;
  sub_license_expiry: string;
  sub_license_minister_gov: RadioMinisterGov;
  sub_license_class: RadioContractClass;
  sub_health_insurance: RadioInsurance;
  sub_pension_insurance: RadioInsurance;
  sub_employment_insurance: RadioInsurance;
  sub_health_branch: string;
  sub_pension_branch: string;
  sub_employment_number: string;
  sub_site_manager_name: string;
  sub_chief_engineer_name: string;
  sub_chief_engineer_qualification: string;
  sub_chief_engineer_assignment: RadioAssignment;
  sub_safety_officer_name: string;
  sub_safety_supervisor_name: string;
  sub_employment_manager_name: string;
  sub_specialist_engineer_name: string;
};

// OCR が拾った工事情報は案件側にマージされるのでここには残さない
export type ExtractedData = SubcontractorData;

const EMPTY_SUB: SubcontractorData = {
  sub_company_name: "",
  sub_company_address: "",
  sub_company_representative: "",
  sub_contract_date: "",
  sub_contract_period_start: "",
  sub_contract_period_end: "",
  sub_work_content: "",
  sub_license_type: "",
  sub_license_number: "",
  sub_license_expiry: "",
  sub_license_minister_gov: "",
  sub_license_class: "",
  sub_health_insurance: "",
  sub_pension_insurance: "",
  sub_employment_insurance: "",
  sub_health_branch: "",
  sub_pension_branch: "",
  sub_employment_number: "",
  sub_site_manager_name: "",
  sub_chief_engineer_name: "",
  sub_chief_engineer_qualification: "",
  sub_chief_engineer_assignment: "",
  sub_safety_officer_name: "",
  sub_safety_supervisor_name: "",
  sub_employment_manager_name: "",
  sub_specialist_engineer_name: "",
};

type Step = "upload" | "review";

export default function MainApp() {
  const [step, setStep] = useState<Step>("upload");
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);

  const [company, setCompany] = useState<CompanyProfile>(DEFAULT_COMPANY_PROFILE);
  const [projects, setProjects] = useState<ProjectInfo[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingXlsx, setIsGeneratingXlsx] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCompany(loadCompanyProfile());
    setProjects(loadProjects());
    setActiveProjectId(loadActiveProjectId());
  }, []);

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;

  const updateActiveProject = useCallback(
    (next: ProjectInfo) => {
      saveProject(next);
      setProjects((prev) => {
        const idx = prev.findIndex((p) => p.id === next.id);
        if (idx === -1) return [...prev, next];
        const copy = prev.slice();
        copy[idx] = next;
        return copy;
      });
    },
    []
  );

  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      if (!activeProject) {
        setError("先に案件を選択または作成してください。");
        return;
      }
      setIsLoading(true);
      setError(null);

      try {
        const formData = new FormData();
        files.forEach((file) => formData.append("files", file));

        const response = await fetch("/api/extract", {
          method: "POST",
          body: formData,
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "抽出に失敗しました");
        }

        // OCR が拾った工事情報は案件側に補完的にマージ（既存値を上書きしない）
        const extracted = result.data || {};
        const projectFieldsFromOcr: Partial<ProjectInfo> = {};
        for (const key of [
          "project_name",
          "project_content",
          "project_location",
        ] as const) {
          const v = extracted[key];
          if (v && !activeProject[key]) projectFieldsFromOcr[key] = v;
        }
        if (Object.keys(projectFieldsFromOcr).length > 0) {
          updateActiveProject({ ...activeProject, ...projectFieldsFromOcr });
        }

        setExtractedData({ ...EMPTY_SUB, ...extracted });
        setStep("review");
      } catch (err) {
        setError(err instanceof Error ? err.message : "エラーが発生しました");
      } finally {
        setIsLoading(false);
      }
    },
    [activeProject, updateActiveProject]
  );

  const handleDataChange = useCallback((data: ExtractedData) => {
    setExtractedData(data);
  }, []);

  const handleGeneratePDF = useCallback(() => {
    if (!extractedData || !activeProject) return;
    generatePDF(extractedData, company, activeProject);
  }, [extractedData, company, activeProject]);

  const handleGenerateXlsx = useCallback(async () => {
    if (!extractedData || !activeProject) return;
    setIsGeneratingXlsx(true);
    setError(null);
    try {
      await generateXlsx(extractedData, company, activeProject);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Excel生成に失敗しました");
    } finally {
      setIsGeneratingXlsx(false);
    }
  }, [extractedData, company, activeProject]);

  const handleReset = useCallback(() => {
    setStep("upload");
    setExtractedData(null);
    setError(null);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-blue-900 text-white shadow">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <h1 className="text-xl font-bold">施工体制台帳 作成ツール</h1>
          <p className="text-blue-200 text-sm mt-0.5">
            案件ごとに管理、下請書類を OCR → 三重県様式に自動書き込み
          </p>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-4">
        <div className="flex items-center gap-2 text-sm">
          <StepBadge num={1} label="案件選択 / アップロード" active={step === "upload"} done={step === "review"} />
          <div className="flex-1 h-px bg-gray-300" />
          <StepBadge num={2} label="内容確認・編集" active={step === "review"} done={false} />
          <div className="flex-1 h-px bg-gray-300" />
          <StepBadge num={3} label="Excel / PDF 出力" active={false} done={false} />
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-4 pb-12 space-y-4">
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {step === "upload" && (
          <>
            <ProjectSelector
              projects={projects}
              activeId={activeProjectId}
              onProjectsChange={setProjects}
              onActiveChange={setActiveProjectId}
            />
            {activeProject ? (
              <FileUpload
                onFilesSelected={handleFilesSelected}
                isLoading={isLoading}
              />
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
                案件を選択または作成すると、書類アップロード欄が表示されます。
              </div>
            )}
          </>
        )}

        {step === "review" && extractedData && activeProject && (
          <ExtractedDataForm
            data={extractedData}
            onChange={handleDataChange}
            onGeneratePDF={handleGeneratePDF}
            onGenerateXlsx={handleGenerateXlsx}
            isGeneratingXlsx={isGeneratingXlsx}
            onBack={handleReset}
            company={company}
            onCompanyChange={setCompany}
            project={activeProject}
            onProjectChange={updateActiveProject}
          />
        )}
      </main>
    </div>
  );
}

function StepBadge({
  num,
  label,
  active,
  done,
}: {
  num: number;
  label: string;
  active: boolean;
  done: boolean;
}) {
  return (
    <div className="flex items-center gap-2 shrink-0">
      <div
        className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
          done
            ? "bg-green-500 text-white"
            : active
            ? "bg-blue-900 text-white"
            : "bg-gray-200 text-gray-500"
        }`}
      >
        {done ? "✓" : num}
      </div>
      <span
        className={`text-sm font-medium hidden sm:inline ${
          active ? "text-blue-900" : done ? "text-green-600" : "text-gray-400"
        }`}
      >
        {label}
      </span>
    </div>
  );
}
