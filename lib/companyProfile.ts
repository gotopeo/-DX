// 自社（元請）の固定プロフィール。
// 一度入力すれば複数案件で共通して使える情報のみを保持する。
// 案件ごとに変わる情報（発注者、工期、現場技術者など）は
// lib/projects.ts 側の ProjectInfo に入れる。

export type RadioMinisterGov = "大臣" | "知事" | "";
export type RadioContractClass = "特定" | "一般" | "";
export type RadioInsurance = "加入" | "未加入" | "適用除外" | "";

export type CompanyProfile = {
  prime_company_name: string;
  prime_company_id: string;
  prime_company_address: string;
  prime_company_representative: string;
  prime_license_type: string;
  prime_license_number: string;
  prime_license_expiry: string;
  prime_license_minister_gov: RadioMinisterGov;
  prime_license_class: RadioContractClass;
  prime_health_insurance: RadioInsurance;
  prime_pension_insurance: RadioInsurance;
  prime_employment_insurance: RadioInsurance;
  prime_health_branch: string;
  prime_pension_branch: string;
  prime_employment_number: string;
};

export const DEFAULT_COMPANY_PROFILE: CompanyProfile = {
  prime_company_name: "",
  prime_company_id: "",
  prime_company_address: "",
  prime_company_representative: "",
  prime_license_type: "",
  prime_license_number: "",
  prime_license_expiry: "",
  prime_license_minister_gov: "",
  prime_license_class: "",
  prime_health_insurance: "",
  prime_pension_insurance: "",
  prime_employment_insurance: "",
  prime_health_branch: "",
  prime_pension_branch: "",
  prime_employment_number: "",
};

const STORAGE_KEY = "sekou-taisei-company-profile";
const LEGACY_KEY = "sekou-taisei-prime-profile";

export function loadCompanyProfile(): CompanyProfile {
  if (typeof window === "undefined") return DEFAULT_COMPANY_PROFILE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_COMPANY_PROFILE, ...JSON.parse(raw) };
    }
    // 旧 PrimeProfile からのマイグレーション
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy);
      return { ...DEFAULT_COMPANY_PROFILE, ...parsed };
    }
    return DEFAULT_COMPANY_PROFILE;
  } catch {
    return DEFAULT_COMPANY_PROFILE;
  }
}

export function saveCompanyProfile(profile: CompanyProfile): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
}
