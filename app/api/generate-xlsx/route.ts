import ExcelJS from "exceljs";
import { NextRequest } from "next/server";
import path from "node:path";

// 三重県版 施工体制台帳テンプレートへの書き込み。
// LEFT side (列 A〜AO) = 元請負人に関する事項（自社プロフィールから）。
// RIGHT side (列 AQ〜CE) = 下請負人に関する事項（OCR で抽出したデータから）。
//
// 丸（〇）印は Excel 側で手動挿入する運用のため、ここでは
// 選択されたラジオ項目の該当語のみをリッチテキストで太字化する。

type PrimeProfile = Record<string, string>;
type SubData = Record<string, string>;

// テンプレートに初期値として入っているサンプルデータを消去する対象セル
const CELLS_TO_CLEAR = [
  // LEFT (元請) データセル
  "N5", "L7", "AC7",
  "H11", "H13",
  "W11", "W13", "AF11", "AF13",
  "H16", "H17",
  "H19", "H20",
  "H22", "AC22",
  "N28", "AC28", "N30", "AC30",
  "R39", "Y39", "AE39", "AK39",
  "H44", "H47", "H49", "K51", "AC51",
  // RIGHT (下請) データセル
  "AX5", "BS5", "AX8",
  "AX11", "AX12", "AX14", "BS14",
  "AX20", "BM20", "BV20",
  "BD31", "BK31", "BS31", "BZ31",
  "BU34", "BU36", "BD38", "BU38",
  "BU40", "BU42", "BU44",
];


function fmtPeriod(start: string, end: string): string {
  const s = start?.trim();
  const e = end?.trim();
  if (!s && !e) return "";
  return `自　${s || ""}\n至　${e || ""}`;
}

function setCell(ws: ExcelJS.Worksheet, addr: string, value: string) {
  if (!value || !value.trim()) return;
  ws.getCell(addr).value = value.trim();
}

function writeRadioLabel(
  ws: ExcelJS.Worksheet,
  cell: string,
  options: string[],
  selected: string,
  separator: string
) {
  // options 全体を表示しつつ、selected と一致するものだけ太字・赤色にする。
  // ExcelJS の rich text を使う。
  const parts: ExcelJS.RichText[] = [];
  options.forEach((opt, i) => {
    if (i > 0) {
      parts.push({ text: separator, font: { color: { argb: "FF666666" } } });
    }
    const isSelected = selected && opt === selected;
    parts.push({
      text: opt,
      font: isSelected
        ? { bold: true, color: { argb: "FFC00000" }, size: 11 }
        : { color: { argb: "FF999999" } },
    });
  });
  ws.getCell(cell).value = { richText: parts };
}

/**
 * 「大臣　特定」のような2属性ラベルセルを太字化する。
 * 大臣/知事 と 特定/一般 は別のラジオグループなので、両方の選択を考慮する。
 */
function writeLicenseMGCell(
  ws: ExcelJS.Worksheet,
  cell: string,
  row1Opts: string[], // 大臣 / 特定
  mg: string,
  cls: string,
  separator: string
) {
  // row1Opts のどちらかが選択中かを判定
  const parts: ExcelJS.RichText[] = [];
  row1Opts.forEach((opt, i) => {
    if (i > 0) {
      parts.push({ text: separator, font: { color: { argb: "FF666666" } } });
    }
    const isSelected =
      (opt === "大臣" && mg === "大臣") ||
      (opt === "知事" && mg === "知事") ||
      (opt === "特定" && cls === "特定") ||
      (opt === "一般" && cls === "一般");
    parts.push({
      text: opt,
      font: isSelected
        ? { bold: true, color: { argb: "FFC00000" }, size: 11 }
        : { color: { argb: "FF999999" } },
    });
  });
  ws.getCell(cell).value = { richText: parts };
}

function writeInsuranceCell(
  ws: ExcelJS.Worksheet,
  cell: string,
  selected: string
) {
  // "加入　　未加入\n適用除外" を再現しつつ selected を太字化
  const parts: ExcelJS.RichText[] = [];
  const push = (text: string, isSelected: boolean) => {
    parts.push({
      text,
      font: isSelected
        ? { bold: true, color: { argb: "FFC00000" }, size: 11 }
        : { color: { argb: "FF999999" } },
    });
  };
  const sep = (text: string) =>
    parts.push({ text, font: { color: { argb: "FF666666" } } });

  push("加入", selected === "加入");
  sep("　　");
  push("未加入", selected === "未加入");
  sep("\n");
  push("適用除外", selected === "適用除外");

  ws.getCell(cell).value = { richText: parts };
}

function fillLeftSide(ws: ExcelJS.Worksheet, p: PrimeProfile) {
  // 会社情報
  const nameWithId = [p.prime_company_name, p.prime_company_id]
    .filter(Boolean)
    .join("　　");
  setCell(ws, "N5", nameWithId);
  setCell(ws, "L7", p.prime_site_name);
  setCell(ws, "AC7", p.prime_site_id ? `現場ID：${p.prime_site_id}` : "");

  // 建設業許可
  setCell(ws, "H13", p.prime_license_type);
  setCell(ws, "W13", p.prime_license_number);
  setCell(ws, "AF13", p.prime_license_expiry);

  // 大臣/知事 + 特定/一般
  const mg = p.prime_license_minister_gov;
  const cls = p.prime_license_class;
  writeLicenseMGCell(ws, "R11", ["大臣", "特定"], mg, cls, "　");
  writeLicenseMGCell(ws, "R13", ["大臣", "特定"], mg, cls, "　");
  writeLicenseMGCell(ws, "R12", ["知事", "一般"], mg, cls, "　");
  writeLicenseMGCell(ws, "R14", ["知事", "一般"], mg, cls, "　");

  // 工事情報
  setCell(ws, "H16", p.project_name);
  setCell(ws, "H17", p.project_content);
  setCell(ws, "H19", p.client_name);
  setCell(ws, "H20", p.client_address);

  // 工期・契約日
  const period = fmtPeriod(
    p.prime_contract_period_start,
    p.prime_contract_period_end
  );
  if (period) ws.getCell("H22").value = period;
  setCell(ws, "AC22", p.prime_contract_date);

  // 契約営業所
  setCell(ws, "N28", p.prime_company_name);
  setCell(ws, "AC28", p.prime_company_address);

  // 健康保険
  setCell(ws, "R39", p.prime_company_name);
  setCell(ws, "Y39", p.prime_health_branch);
  setCell(ws, "AE39", p.prime_pension_branch);
  setCell(ws, "AK39", p.prime_employment_number);
  writeInsuranceCell(ws, "N35", p.prime_health_insurance);
  writeInsuranceCell(ws, "X35", p.prime_pension_insurance);
  writeInsuranceCell(ws, "AG35", p.prime_employment_insurance);

  // 監督員・現場代理人・技術者
  setCell(ws, "H44", p.client_supervisor_name);
  setCell(ws, "H47", p.prime_supervisor_name);
  setCell(ws, "H49", p.prime_site_manager_name);
  setCell(ws, "K51", p.prime_chief_engineer_name);
  setCell(ws, "AC51", p.prime_chief_engineer_qualification);

  // 専任/非専任
  const assign = p.prime_chief_engineer_assignment;
  writeRadioLabel(ws, "H51", ["専任"], assign === "専任" ? "専任" : "", "");
  writeRadioLabel(
    ws,
    "H52",
    ["非専任"],
    assign === "非専任" ? "非専任" : "",
    ""
  );
}

function fillRightSide(ws: ExcelJS.Worksheet, s: SubData) {
  // 会社情報
  setCell(ws, "AX5", s.sub_company_name);
  setCell(ws, "BS5", s.sub_company_representative);
  setCell(ws, "AX8", s.sub_company_address);

  // 工事内容 / 工期 / 契約日
  setCell(ws, "AX11", s.project_name);
  setCell(ws, "AX12", s.sub_work_content || s.project_content);
  const period = fmtPeriod(
    s.sub_contract_period_start,
    s.sub_contract_period_end
  );
  if (period) ws.getCell("AX14").value = period;
  setCell(ws, "BS14", s.sub_contract_date);

  // 建設業許可
  setCell(ws, "AX20", s.sub_license_type);
  setCell(ws, "BM20", s.sub_license_number);
  setCell(ws, "BV20", s.sub_license_expiry);

  // 大臣/知事 + 特定/一般
  const mg = s.sub_license_minister_gov;
  const cls = s.sub_license_class;
  writeLicenseMGCell(ws, "BH20", ["大臣", "特定"], mg, cls, "　");
  writeLicenseMGCell(ws, "BH21", ["知事", "一般"], mg, cls, "　");

  // 健康保険
  setCell(ws, "BD31", s.sub_company_name);
  setCell(ws, "BK31", s.sub_health_branch);
  setCell(ws, "BS31", s.sub_pension_branch);
  setCell(ws, "BZ31", s.sub_employment_number);
  writeInsuranceCell(ws, "BD27", s.sub_health_insurance);
  writeInsuranceCell(ws, "BN27", s.sub_pension_insurance);
  writeInsuranceCell(ws, "BW27", s.sub_employment_insurance);

  // 技術者・代理人
  setCell(ws, "BU34", s.sub_safety_officer_name);
  setCell(ws, "BU36", s.sub_safety_supervisor_name);
  setCell(ws, "BD38", s.sub_chief_engineer_name);
  setCell(ws, "BU38", s.sub_employment_manager_name);
  setCell(ws, "BU40", s.sub_specialist_engineer_name);
  setCell(ws, "BU42", s.sub_chief_engineer_qualification);

  // 専任/非専任 (主任技術者)
  const assign = s.sub_chief_engineer_assignment;
  writeRadioLabel(ws, "AZ38", ["専任"], assign === "専任" ? "専任" : "", "");
  writeRadioLabel(
    ws,
    "AZ39",
    ["非専任"],
    assign === "非専任" ? "非専任" : "",
    ""
  );
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const sub: SubData = body.data || {};
    // CompanyProfile と ProjectInfo を合成して従来の PrimeProfile 形式に変換
    const prime: PrimeProfile = { ...(body.company || {}), ...(body.project || {}) };

    const templatePath = path.join(
      process.cwd(),
      "public",
      "templates",
      "sekou-taisei-template.xlsx"
    );

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(templatePath);

    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      return Response.json({ error: "テンプレート読込失敗" }, { status: 500 });
    }

    // 1. テンプレートのサンプルデータを全消去
    for (const addr of CELLS_TO_CLEAR) {
      worksheet.getCell(addr).value = null;
    }

    // 2. 自社 + 案件情報から LEFT 側を埋める
    const leftData: PrimeProfile = {
      ...prime,
      // 工事名・内容は案件側が主、OCR 結果があれば補助的に
      project_name: prime.project_name || sub.project_name || "",
      project_content: prime.project_content || sub.project_content || "",
    };
    fillLeftSide(worksheet, leftData);

    // 3. 下請データから RIGHT 側を埋める
    fillRightSide(worksheet, sub);

    const buffer = await workbook.xlsx.writeBuffer();
    const filename = `sekou-taisei-${Date.now()}.xlsx`;

    return new Response(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("generate-xlsx error:", error);
    return Response.json(
      { error: "Excel生成に失敗しました" },
      { status: 500 }
    );
  }
}

