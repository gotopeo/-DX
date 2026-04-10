import { ExtractedData } from "@/components/MainApp";

export function generatePDF(data: ExtractedData) {
  sessionStorage.setItem("sekou-taisei-data", JSON.stringify(data));
  window.open("/print", "_blank");
}
