"use client";

import { useState, useCallback } from "react";
import FileUpload from "./FileUpload";
import ExtractedDataForm from "./ExtractedDataForm";
import { generatePDF } from "@/lib/generatePDF";
import { generateXlsx } from "@/lib/generateXlsx";

export type ExtractedData = {
  project_name: string;
  project_content: string;
  project_location: string;
  client_name: string;
  client_address: string;
  contract_period_start: string;
  contract_period_end: string;
  contract_amount: string;
  contractor_name: string;
  contractor_address: string;
  contractor_representative: string;
  license_number: string;
  license_type: string;
  license_expiry: string;
  health_insurance: string;
  pension_insurance: string;
  employment_insurance: string;
  chief_engineer_name: string;
  chief_engineer_qualification: string;
  engineer_type: string;
};

type Step = "upload" | "review";

export default function MainApp() {
  const [step, setStep] = useState<Step>("upload");
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingXlsx, setIsGeneratingXlsx] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

      setExtractedData(result.data);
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
      await generateXlsx(extractedData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Excel生成に失敗しました");
    } finally {
      setIsGeneratingXlsx(false);
    }
  }, [extractedData]);

  const handleReset = useCallback(() => {
    setStep("upload");
    setExtractedData(null);
    setError(null);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-blue-900 text-white shadow">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <h1 className="text-xl font-bold">施工体制台帳 作成ツール</h1>
          <p className="text-blue-200 text-sm mt-0.5">
            書類をアップロードするだけで自動生成
          </p>
        </div>
      </header>

      {/* Step indicator */}
      <div className="max-w-5xl mx-auto px-4 py-4">
        <div className="flex items-center gap-2 text-sm">
          <StepBadge num={1} label="書類アップロード" active={step === "upload"} done={step === "review"} />
          <div className="flex-1 h-px bg-gray-300" />
          <StepBadge num={2} label="内容確認・編集" active={step === "review"} done={false} />
          <div className="flex-1 h-px bg-gray-300" />
          <StepBadge num={3} label="印刷 / PDF保存" active={false} done={false} />
        </div>
      </div>

      {/* Main content */}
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
