import type { ExtractedData } from "@/components/MainApp";
import type { PrimeProfile } from "@/lib/primeProfile";

export async function generateXlsx(
  data: ExtractedData,
  prime: PrimeProfile
) {
  const response = await fetch("/api/generate-xlsx", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data, prime }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: "Excel生成失敗" }));
    throw new Error(err.error || "Excel生成失敗");
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `施工体制台帳_${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
