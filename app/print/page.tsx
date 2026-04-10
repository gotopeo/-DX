"use client";

import { useEffect, useState } from "react";
import { ExtractedData } from "@/components/MainApp";

export default function PrintPage() {
  const [data, setData] = useState<ExtractedData | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("sekou-taisei-data");
    if (raw) {
      setData(JSON.parse(raw));
    }
  }, []);

  if (!data) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-500">
        データがありません
      </div>
    );
  }

  const val = (v: string) => v || "　";

  return (
    <>
      {/* Print controls - hidden when printing */}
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

      {/* Document */}
      <div className="print:mt-0 mt-14 bg-gray-100 min-h-screen print:bg-white">
        <div
          className="bg-white mx-auto shadow print:shadow-none"
          style={{
            width: "210mm",
            minHeight: "297mm",
            padding: "15mm 15mm 15mm 15mm",
            fontFamily: '"Hiragino Kaku Gothic ProN", "Meiryo", "MS Gothic", sans-serif',
            fontSize: "10pt",
          }}
        >
          {/* Document title */}
          <div className="text-center mb-4">
            <h1 style={{ fontSize: "16pt", fontWeight: "bold", letterSpacing: "0.2em", marginBottom: "2mm" }}>
              施 工 体 制 台 帳
            </h1>
            <p style={{ fontSize: "8pt", color: "#555" }}>
              （建設業法第24条の８第１項の規定により作成）
            </p>
          </div>

          {/* 工事情報 */}
          <Section title="工事情報">
            <Row label="工事名称" value={val(data.project_name)} />
            <Row label="工事内容" value={val(data.project_content)} />
            <Row label="工事場所" value={val(data.project_location)} />
            <Row label="発注者名" value={val(data.client_name)} />
            <Row label="発注者住所" value={val(data.client_address)} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>
              <Row label="工期（自）" value={val(data.contract_period_start)} noBorderRight />
              <Row label="工期（至）" value={val(data.contract_period_end)} />
            </div>
            <Row label="請負代金額（税込）" value={val(data.contract_amount)} />
          </Section>

          {/* 元請業者情報 */}
          <Section title="元請負人に関する事項">
            <Row label="商号又は名称" value={val(data.contractor_name)} />
            <Row label="住所" value={val(data.contractor_address)} />
            <Row label="代表者名" value={val(data.contractor_representative)} />
            <Row label="建設業許可番号" value={val(data.license_number)} />
            <Row label="許可を受けた建設業の種類" value={val(data.license_type)} />
            <Row label="建設業許可有効期限" value={val(data.license_expiry)} />
          </Section>

          {/* 社会保険 */}
          <Section title="健康保険等の加入状況">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr" }}>
              <Row label="健康保険" value={val(data.health_insurance)} noBorderRight />
              <Row label="厚生年金保険" value={val(data.pension_insurance)} noBorderRight />
              <Row label="雇用保険" value={val(data.employment_insurance)} />
            </div>
          </Section>

          {/* 技術者 */}
          <Section title="主任技術者又は監理技術者">
            <Row label="技術者の種別" value={val(data.engineer_type)} />
            <Row label="氏名" value={val(data.chief_engineer_name)} />
            <Row label="資格・免許" value={val(data.chief_engineer_qualification)} />
          </Section>

          {/* 作成日・押印欄 */}
          <div style={{ marginTop: "8mm", display: "grid", gridTemplateColumns: "1fr auto" }}>
            <div style={{ fontSize: "9pt", color: "#555", alignSelf: "flex-end" }}>
              作成日：{new Date().toLocaleDateString("ja-JP", { year: "numeric", month: "long", day: "numeric" })}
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

function Row({
  label,
  value,
  noBorderRight,
}: {
  label: string;
  value: string;
  noBorderRight?: boolean;
}) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "45mm 1fr",
        borderBottom: "1px solid #ddd",
        borderRight: noBorderRight ? "none" : undefined,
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
