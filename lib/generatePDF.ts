import type { ExtractedData } from "@/components/MainApp";
import type { CompanyProfile } from "@/lib/companyProfile";
import type { ProjectInfo } from "@/lib/projects";

export function generatePDF(
  data: ExtractedData,
  company: CompanyProfile,
  project: ProjectInfo
) {
  sessionStorage.setItem(
    "sekou-taisei-data",
    JSON.stringify({ data, company, project })
  );
  window.open("/print", "_blank");
}
