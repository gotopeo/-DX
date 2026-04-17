"use client";

import { ExtractedData } from "./MainApp";

type Props = {
  data: ExtractedData;
  onChange: (data: ExtractedData) => void;
  onGeneratePDF: () => void;
  onGenerateXlsx: () => void;
  isGeneratingXlsx: boolean;
  onBack: () => void;
};

type FieldConfig = {
  key: keyof ExtractedData;
  label: string;
  placeholder?: string;
  wide?: boolean;
};

const SECTIONS: { title: string; fields: FieldConfig[] }[] = [
  {
    title: "工事情報",
    fields: [
      { key: "project_name", label: "工事名称", wide: true },
      { key: "project_content", label: "工事内容", wide: true },
      { key: "project_location", label: "工事場所", wide: true },
      { key: "contract_period_start", label: "工期（自）", placeholder: "例: 令和6年4月1日" },
      { key: "contract_period_end", label: "工期（至）", placeholder: "例: 令和6年12月31日" },
      { key: "contract_amount", label: "請負代金額（税込）", placeholder: "例: 10,000,000円" },
    ],
  },
  {
    title: "発注者情報",
    fields: [
      { key: "client_name", label: "発注者名", wide: true },
      { key: "client_address", label: "発注者住所", wide: true },
    ],
  },
  {
    title: "施工業者情報（元請）",
    fields: [
      { key: "contractor_name", label: "施工業者名", wide: true },
      { key: "contractor_address", label: "施工業者住所", wide: true },
      { key: "contractor_representative", label: "代表者名" },
      { key: "license_number", label: "建設業許可番号", wide: true, placeholder: "例: 国土交通大臣許可（特-〇）第〇〇〇〇〇号" },
      { key: "license_type", label: "許可業種", wide: true, placeholder: "例: 土木工事業、建築工事業" },
      { key: "license_expiry", label: "建設業許可有効期限", placeholder: "例: 令和8年3月31日" },
    ],
  },
  {
    title: "社会保険加入状況",
    fields: [
      { key: "health_insurance", label: "健康保険", placeholder: "加入・未加入・適用除外" },
      { key: "pension_insurance", label: "厚生年金保険", placeholder: "加入・未加入・適用除外" },
      { key: "employment_insurance", label: "雇用保険", placeholder: "加入・未加入・適用除外" },
    ],
  },
  {
    title: "技術者情報",
    fields: [
      { key: "engineer_type", label: "技術者種別", placeholder: "主任技術者・監理技術者" },
      { key: "chief_engineer_name", label: "技術者名" },
      { key: "chief_engineer_qualification", label: "資格・免許", wide: true, placeholder: "例: 1級土木施工管理技士" },
    ],
  },
];

export default function ExtractedDataForm({
  data,
  onChange,
  onGeneratePDF,
  onGenerateXlsx,
  isGeneratingXlsx,
  onBack,
}: Props) {
  const handleChange = (key: keyof ExtractedData, value: string) => {
    onChange({ ...data, [key]: value });
  };

  return (
    <div className="space-y-4">
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
        AIが書類から情報を抽出しました。内容を確認・修正してから Excel もしくは PDF を出力してください。
        <br />
        <span className="text-xs">
          ※ Excel は三重県様式テンプレートに書き込んだ `.xlsx` ファイルをダウンロードします。
        </span>
      </div>

      {SECTIONS.map((section) => (
        <div key={section.title} className="bg-white rounded-xl shadow p-6">
          <h3 className="text-base font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-100">
            {section.title}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {section.fields.map(({ key, label, placeholder, wide }) => (
              <div key={key} className={wide ? "sm:col-span-2" : ""}>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  {label}
                </label>
                <input
                  type="text"
                  value={data[key]}
                  onChange={(e) => handleChange(key, e.target.value)}
                  placeholder={placeholder || label}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder-gray-300"
                />
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Action buttons */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={onBack}
          className="px-6 py-3 border border-gray-300 text-gray-600 rounded-lg font-medium hover:bg-gray-50 transition-colors"
        >
          戻る
        </button>
        <button
          onClick={onGenerateXlsx}
          disabled={isGeneratingXlsx}
          className="flex-1 bg-green-700 text-white py-3 rounded-lg font-medium hover:bg-green-800 transition-colors text-center disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isGeneratingXlsx ? "生成中..." : "Excel（三重県様式）をダウンロード"}
        </button>
        <button
          onClick={onGeneratePDF}
          className="flex-1 bg-blue-900 text-white py-3 rounded-lg font-medium hover:bg-blue-800 transition-colors text-center"
        >
          PDFプレビュー / 印刷
        </button>
      </div>
    </div>
  );
}
