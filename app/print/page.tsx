"use client";

import { useEffect, useState } from "react";
import type { ExtractedData } from "@/components/MainApp";
import {
  DEFAULT_COMPANY_PROFILE,
  type CompanyProfile,
} from "@/lib/companyProfile";
import type { ProjectInfo } from "@/lib/projects";

type PrintPayload = {
  data: ExtractedData;
  company: CompanyProfile;
  project: ProjectInfo;
};

export default function PrintPage() {
  const [payload, setPayload] = useState<PrintPayload | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("sekou-taisei-data");
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed?.data && parsed?.company && parsed?.project) {
          setPayload(parsed);
        }
      } catch {
        // ignore
      }
    }
  }, []);

  if (!payload) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-500">
        データがありません
      </div>
    );
  }

  const { data, company, project } = payload;
  const left = { ...DEFAULT_COMPANY_PROFILE, ...company, ...project };
  const val = (v: string) => (v || "").trim() || "　";
  const radio = (selected: string, options: string[]) =>
    options
      .map((opt) => (opt === selected ? `【${opt}】` : opt))
      .join("　");

  return (
    <>
      <div className="print:hidden fixed top-0 left-0 right-0 bg-blue-900 text-white px-6 py-3 flex items-center justify-between z-10 shadow">
        <span className="font-semibold">施工体制台帳 プレビュー</span>
        <div className="flex gap-3">
          <button
            onClick={() => window.close()}
            className="px-4 py-1.5 border border-white/40 rounded text-sm hover:bg-white/10"
          >
            閉じる
          </button>
          <button
            onClick={() => window.print()}
            className="px-5 py-1.5 bg-white text-blue-900 rounded text-sm font-semibold hover:bg-blue-50"
          >
            印刷 / PDFとして保存
          </button>
        </div>
      </div>

      <div className="print:mt-0 mt-14 bg-gray-100 min-h-screen print:bg-white">
        <div
          className="bg-white mx-auto shadow print:shadow-none"
          style={{
            width: "210mm",
            minHeight: "297mm",
            padding: "15mm 15mm 15mm 15mm",
            fontFamily:
              '"Hiragino Kaku Gothic ProN", "Meiryo", "MS Gothic", sans-serif',
            fontSize: "10pt",
          }}
        >
          <div className="text-center mb-4">
            <h1
              style={{
                fontSize: "16pt",
                fontWeight: "bold",
                letterSpacing: "0.2em",
                marginBottom: "2mm",
              }}
            >
              施 工 体 制 台 帳
            </h1>
            <p style={{ fontSize: "8pt", color: "#555" }}>
              （建設業法第24条の８第１項の規定により作成） / 案件: {project.name}
            </p>
          </div>

          <Section title="工事情報">
            <Row label="工事名称" value={val(left.project_name)} />
            <Row label="工事内容" value={val(left.project_content)} />
            <Row label="工事場所" value={val(left.project_location)} />
            <Row label="発注者名" value={val(left.client_name)} />
            <Row label="発注者住所" value={val(left.client_address)} />
            <Row
              label="元請 工期"
              value={`自 ${val(left.prime_contract_period_start)} ／ 至 ${val(
                left.prime_contract_period_end
              )}`}
            />
          </Section>

          <Section title="元請負人に関する事項">
            <Row label="商号又は名称" value={val(left.prime_company_name)} />
            <Row label="住所" value={val(left.prime_company_address)} />
            <Row label="代表者名" value={val(left.prime_company_representative)} />
            <Row label="許可業種" value={val(left.prime_license_type)} />
            <Row label="許可番号" value={val(left.prime_license_number)} />
            <Row
              label="許可区分"
              value={`${radio(left.prime_license_minister_gov, [
                "大臣",
                "知事",
              ])}　／　${radio(left.prime_license_class, ["特定", "一般"])}`}
            />
            <Row label="許可有効期限" value={val(left.prime_license_expiry)} />
            <Row
              label="監理/主任技術者"
              value={`${val(left.prime_chief_engineer_name)}　（${radio(
                left.prime_chief_engineer_assignment,
                ["専任", "非専任"]
              )}）`}
            />
            <Row
              label="技術者 資格"
              value={val(left.prime_chief_engineer_qualification)}
            />
            <Row label="現場代理人" value={val(left.prime_site_manager_name)} />
          </Section>

          <Section title="下請負人に関する事項">
            <Row label="商号又は名称" value={val(data.sub_company_name)} />
            <Row label="住所" value={val(data.sub_company_address)} />
            <Row label="代表者名" value={val(data.sub_company_representative)} />
            <Row label="担当工事内容" value={val(data.sub_work_content)} />
            <Row label="許可業種" value={val(data.sub_license_type)} />
            <Row label="許可番号" value={val(data.sub_license_number)} />
            <Row
              label="許可区分"
              value={`${radio(data.sub_license_minister_gov, [
                "大臣",
                "知事",
              ])}　／　${radio(data.sub_license_class, ["特定", "一般"])}`}
            />
            <Row label="許可有効期限" value={val(data.sub_license_expiry)} />
            <Row label="契約日" value={val(data.sub_contract_date)} />
            <Row
              label="下請 工期"
              value={`自 ${val(data.sub_contract_period_start)} ／ 至 ${val(
                data.sub_contract_period_end
              )}`}
            />
            <Row
              label="主任技術者"
              value={`${val(data.sub_chief_engineer_name)}　（${radio(
                data.sub_chief_engineer_assignment,
                ["専任", "非専任"]
              )}）`}
            />
            <Row
              label="主任技術者 資格"
              value={val(data.sub_chief_engineer_qualification)}
            />
            <Row label="専門技術者" value={val(data.sub_specialist_engineer_name)} />
            <Row label="現場代理人" value={val(data.sub_site_manager_name)} />
            <Row label="安全衛生責任者" value={val(data.sub_safety_officer_name)} />
            <Row
              label="安全衛生推進者"
              value={val(data.sub_safety_supervisor_name)}
            />
            <Row
              label="雇用管理責任者"
              value={val(data.sub_employment_manager_name)}
            />
          </Section>

          <Section title="健康保険等の加入状況（下請）">
            <Row
              label="健康保険"
              value={radio(data.sub_health_insurance, ["加入", "未加入", "適用除外"])}
            />
            <Row
              label="厚生年金保険"
              value={radio(data.sub_pension_insurance, ["加入", "未加入", "適用除外"])}
            />
            <Row
              label="雇用保険"
              value={radio(data.sub_employment_insurance, ["加入", "未加入", "適用除外"])}
            />
          </Section>

          <div
            style={{
              marginTop: "8mm",
              display: "grid",
              gridTemplateColumns: "1fr auto",
            }}
          >
            <div style={{ fontSize: "9pt", color: "#555", alignSelf: "flex-end" }}>
              作成日：
              {new Date().toLocaleDateString("ja-JP", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </div>
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  border: "1px solid #999",
                  width: "25mm",
                  height: "25mm",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "8pt",
                  color: "#999",
                }}
              >
                代表者印
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @page {
          size: A4;
          margin: 0;
        }
        @media print {
          body { margin: 0; }
        }
      `}</style>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: "5mm" }}>
      <div
        style={{
          background: "#1e3a8a",
          color: "white",
          padding: "1.5mm 3mm",
          fontSize: "9pt",
          fontWeight: "bold",
          marginBottom: 0,
        }}
      >
        {title}
      </div>
      <div style={{ border: "1px solid #1e3a8a", borderTop: "none" }}>
        {children}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "45mm 1fr",
        borderBottom: "1px solid #ddd",
      }}
    >
      <div
        style={{
          background: "#f0f4fb",
          padding: "1.5mm 3mm",
          fontSize: "8.5pt",
          fontWeight: "bold",
          color: "#333",
          borderRight: "1px solid #ddd",
          display: "flex",
          alignItems: "center",
        }}
      >
        {label}
      </div>
      <div
        style={{
          padding: "1.5mm 3mm",
          fontSize: "9pt",
          minHeight: "7mm",
          display: "flex",
          alignItems: "center",
          wordBreak: "break-all",
        }}
      >
        {value}
      </div>
    </div>
  );
}
