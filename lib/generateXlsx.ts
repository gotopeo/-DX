import type { ExtractedData } from "@/components/MainApp";
import type { CompanyProfile } from "@/lib/companyProfile";
import type { ProjectInfo } from "@/lib/projects";

export async function generateXlsx(
  data: ExtractedData,
  company: CompanyProfile,
  project: ProjectInfo
) {
  const response = await fetch("/api/generate-xlsx", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data, company, project }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: "Excel生成失敗" }));
    throw new Error(err.error || "Excel生成失敗");
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const safeName = project.name.replace(/[\\/:*?"<>|]/g, "_");
  const today = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `施工体制台帳_${safeName}_${today}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
