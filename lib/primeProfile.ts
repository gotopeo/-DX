// 元請（自社）プロフィール。
// 将来的には設定 UI から編集できるようにしますが、現段階ではデフォルト値を
// 直接編集するか、ブラウザの localStorage に保存された値を読み込みます。

import type {
  RadioMinisterGov,
  RadioContractClass,
  RadioInsurance,
} from "@/components/MainApp";

export type PrimeProfile = {
  // 会社情報（台帳 LEFT / 元請欄）
  prime_company_name: string;
  prime_company_id: string; // 事業者ID
  prime_company_address: string;
  prime_company_representative: string;
  // 事業所・現場
  prime_site_name: string;
  prime_site_id: string;
  // 建設業許可
  prime_license_type: string;
  prime_license_number: string;
  prime_license_expiry: string;
  prime_license_minister_gov: RadioMinisterGov;
  prime_license_class: RadioContractClass;
  // 発注者 / 工事
  client_name: string;
  client_address: string;
  client_supervisor_name: string; // 発注者の監督員名
  // 契約
  prime_contract_period_start: string;
  prime_contract_period_end: string;
  prime_contract_date: string;
  // 保険
  prime_health_insurance: RadioInsurance;
  prime_pension_insurance: RadioInsurance;
  prime_employment_insurance: RadioInsurance;
  prime_health_branch: string;
  prime_pension_branch: string;
  prime_employment_number: string;
  // 技術者・代理人
  prime_supervisor_name: string; // 元請 監督員名
  prime_site_manager_name: string; // 現場代理人
  prime_chief_engineer_name: string; // 監理/主任技術者
  prime_chief_engineer_qualification: string;
  prime_chief_engineer_assignment: "専任" | "非専任" | "";
};

export const DEFAULT_PRIME_PROFILE: PrimeProfile = {
  prime_company_name: "",
  prime_company_id: "",
  prime_company_address: "",
  prime_company_representative: "",
  prime_site_name: "",
  prime_site_id: "",
  prime_license_type: "",
  prime_license_number: "",
  prime_license_expiry: "",
  prime_license_minister_gov: "",
  prime_license_class: "",
  client_name: "",
  client_address: "",
  client_supervisor_name: "",
  prime_contract_period_start: "",
  prime_contract_period_end: "",
  prime_contract_date: "",
  prime_health_insurance: "",
  prime_pension_insurance: "",
  prime_employment_insurance: "",
  prime_health_branch: "",
  prime_pension_branch: "",
  prime_employment_number: "",
  prime_supervisor_name: "",
  prime_site_manager_name: "",
  prime_chief_engineer_name: "",
  prime_chief_engineer_qualification: "",
  prime_chief_engineer_assignment: "",
};

const STORAGE_KEY = "sekou-taisei-prime-profile";

export function loadPrimeProfile(): PrimeProfile {
  if (typeof window === "undefined") return DEFAULT_PRIME_PROFILE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PRIME_PROFILE;
    return { ...DEFAULT_PRIME_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PRIME_PROFILE;
  }
}

export function savePrimeProfile(profile: PrimeProfile): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
}
