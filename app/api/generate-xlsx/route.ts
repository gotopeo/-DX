import ExcelJS from "exceljs";
import { NextRequest } from "next/server";
import path from "node:path";

// Cell mapping for 三重県版 施工体制台帳 template.
// LEFT side (cols A–AO) = 元請負人 information.
// RIGHT side (cols AQ–CE) = 下請負人 information (left blank — user fills in Excel).
//
// These addresses were derived by inspecting the shipped template's
// worksheet XML; they correspond to the top-left cell of each merged range.
type CellMap = Record<string, string>;

const CELLS_TO_CLEAR = [
  // LEFT — data from the example shipped in the template
  "N5", "L7", "AC7",
  "H11", "O11", "R11", "W11", "AF11",
  "H13", "O13", "R13", "W13", "AF13",
  "R12", "R14",
  "H16", "H17",
  "H19", "H20",
  "H22", "AC22",
  "N28", "AC28", "N30", "AC30",
  "R39", "Y39", "AE39", "AK39",
  "H44", "H47", "H49", "K51", "AC51",
  "H51", "H52",
  // RIGHT — 下請 example data, always cleared
  "AX5", "BS5", "AX8",
  "AX11", "AX12", "AX14", "BS14",
  "AX20", "BH20", "BM20", "BV20", "BH21",
  "BD31", "BK31", "BS31", "BZ31",
  "BU34", "BU36", "BD38", "BU38",
  "AZ38", "AZ39", "AZ40", "BU40", "BU42", "BU44",
];

function formatPeriod(start: string, end: string): string {
  const s = start?.trim();
  const e = end?.trim();
  if (!s && !e) return "";
  return `自　${s || ""}\n至　${e || ""}`;
}

function buildCellValues(data: Record<string, string>): CellMap {
  const map: CellMap = {};
  const set = (cell: string, value: string) => {
    if (value && value.trim()) map[cell] = value.trim();
  };

  // Project
  set("H16", data.project_name);
  set("H17", data.project_content);
  set("L7", data.project_name);

  // Client (発注者)
  set("H19", data.client_name);
  set("H20", data.client_address);

  // Contract period (工期)
  const period = formatPeriod(data.contract_period_start, data.contract_period_end);
  if (period) map["H22"] = period;

  // Contractor (元請)
  set("N5", data.contractor_name);
  set("N28", data.contractor_name);
  set("AC28", data.contractor_address);

  // License
  set("W13", data.license_number);
  set("AF13", data.license_expiry);
  set("H13", data.license_type);

  // Chief engineer
  set("H47", data.chief_engineer_name);
  set("H49", data.chief_engineer_name);
  set("K51", data.chief_engineer_name);
  set("AC51", data.chief_engineer_qualification);

  return map;
}

export async function POST(request: NextRequest) {
  try {
    const data = (await request.json()) as Record<string, string>;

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

    // Clear example data cells
    for (const addr of CELLS_TO_CLEAR) {
      const cell = worksheet.getCell(addr);
      cell.value = null;
    }

    // Fill in user-provided values
    const values = buildCellValues(data);
    for (const [addr, value] of Object.entries(values)) {
      worksheet.getCell(addr).value = value;
    }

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
