"use client";

import { useState, useCallback, useEffect } from "react";
import FileUpload from "./FileUpload";
import ExtractedDataForm from "./ExtractedDataForm";
import { generatePDF } from "@/lib/generatePDF";
import { generateXlsx } from "@/lib/generateXlsx";
import {
  DEFAULT_PRIME_PROFILE,
  PrimeProfile,
  loadPrimeProfile,
} from "@/lib/primeProfile";

// Fields marked (manual) cannot reliably be OCR'd — the UI highlights them
// so the user knows to verify or enter them by hand.
export type RadioMinisterGov = "大臣" | "知事" | "";
export type RadioContractClass = "特定" | "一般" | "";
export type RadioInsurance = "加入" | "未加入" | "適用除外" | "";
export type RadioAssignment = "専任" | "非専任" | "";

export type SubcontractorData = {
  // 会社情報
  sub_company_name: string;
  sub_company_address: string;
  sub_company_representative: string;
  // 契約
  sub_contract_date: string;
  sub_contract_period_start: string;
  sub_contract_period_end: string;
  sub_work_content: string;
  // 建設業許可
  sub_license_type: string;
  sub_license_number: string;
  sub_license_expiry: string;
  sub_license_minister_gov: RadioMinisterGov;
  sub_license_class: RadioContractClass;
  // 保険
  sub_health_insurance: RadioInsurance;
  sub_pension_insurance: RadioInsurance;
  sub_employment_insurance: RadioInsurance;
  sub_health_branch: string;
  sub_pension_branch: string;
  sub_employment_number: string;
  // 技術者・代理人
  sub_site_manager_name: string;
  sub_chief_engineer_name: string;
  sub_chief_engineer_qualification: string;
  sub_chief_engineer_assignment: RadioAssignment;
  sub_safety_officer_name: string;
  sub_safety_supervisor_name: string;
  sub_employment_manager_name: string;
  sub_specialist_engineer_name: string;
};

export type ExtractedData = SubcontractorData & {
  // プロジェクト情報 (OCR if present in contract)
  project_name: string;
  project_content: string;
  project_location: string;
};

const EMPTY: ExtractedData = {
  project_name: "",
  project_content: "",
  project_location: "",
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
  const [primeProfile, setPrimeProfile] = useState<PrimeProfile>(
    DEFAULT_PRIME_PROFILE
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingXlsx, setIsGeneratingXlsx] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPrimeProfile(loadPrimeProfile());
  }, []);

  const handleFilesSelected = useCallback(async (files: File[]) => {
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

      setExtractedData({ ...EMPTY, ...result.data });
      setStep("review");
    } catch (err) {
      setError(err instanceof Error ? err.message : "エラーが発生しました");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleDataChange = useCallback((data: ExtractedData) => {
    setExtractedData(data);
  }, []);

  const handleGeneratePDF = useCallback(() => {
    if (!extractedData) return;
    generatePDF(extractedData);
  }, [extractedData]);

  const handleGenerateXlsx = useCallback(async () => {
    if (!extractedData) return;
    setIsGeneratingXlsx(true);
    setError(null);
    try {
      await generateXlsx(extractedData, primeProfile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Excel生成に失敗しました");
    } finally {
      setIsGeneratingXlsx(false);
    }
  }, [extractedData, primeProfile]);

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
            下請業者の書類をアップロード → 三重県様式に自動書き込み
          </p>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-4">
        <div className="flex items-center gap-2 text-sm">
          <StepBadge num={1} label="書類アップロード" active={step === "upload"} done={step === "review"} />
          <div className="flex-1 h-px bg-gray-300" />
          <StepBadge num={2} label="内容確認・編集" active={step === "review"} done={false} />
          <div className="flex-1 h-px bg-gray-300" />
          <StepBadge num={3} label="Excel / PDF 出力" active={false} done={false} />
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-4 pb-12">
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {step === "upload" && (
          <FileUpload onFilesSelected={handleFilesSelected} isLoading={isLoading} />
        )}

        {step === "review" && extractedData && (
          <ExtractedDataForm
            data={extractedData}
            onChange={handleDataChange}
            onGeneratePDF={handleGeneratePDF}
            onGenerateXlsx={handleGenerateXlsx}
            isGeneratingXlsx={isGeneratingXlsx}
            onBack={handleReset}
            primeProfile={primeProfile}
            onPrimeProfileChange={setPrimeProfile}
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
