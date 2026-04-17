import type { ExtractedData } from "@/components/MainApp";
import { loadPrimeProfile } from "@/lib/primeProfile";

export function generatePDF(data: ExtractedData) {
  const prime = loadPrimeProfile();
  sessionStorage.setItem(
    "sekou-taisei-data",
    JSON.stringify({ data, prime })
  );
  window.open("/print", "_blank");
}
