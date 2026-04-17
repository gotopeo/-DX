import Anthropic from "@anthropic-ai/sdk";
import { NextRequest } from "next/server";

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const files = formData.getAll("files") as File[];

    if (files.length === 0) {
      return Response.json({ error: "ファイルが選択されていません" }, { status: 400 });
    }

    const contentParts: Anthropic.MessageParam["content"] = [];

    for (const file of files) {
      const arrayBuffer = await file.arrayBuffer();
      const base64 = Buffer.from(arrayBuffer).toString("base64");
      const mediaType = file.type as
        | "image/jpeg"
        | "image/png"
        | "image/gif"
        | "image/webp"
        | "application/pdf";

      if (mediaType === "application/pdf") {
        contentParts.push({
          type: "document",
          source: {
            type: "base64",
            media_type: "application/pdf",
            data: base64,
          },
          title: file.name,
        });
      } else if (
        mediaType === "image/jpeg" ||
        mediaType === "image/png" ||
        mediaType === "image/gif" ||
        mediaType === "image/webp"
      ) {
        contentParts.push({
          type: "image",
          source: {
            type: "base64",
            media_type: mediaType,
            data: base64,
          },
        });
      }
    }

    contentParts.push({
      type: "text",
      text: `アップロードされた書類（下請業者の建設業許可証、注文書、契約書、保険関係書類等）から、施工体制台帳の「下請負人に関する事項」欄に記載する情報を抽出してください。

以下のJSON形式で返してください。情報が書類に記載されていない場合は空文字 "" としてください。ラジオ選択（\`sub_license_minister_gov\`, \`sub_license_class\`, \`sub_*_insurance\`, \`sub_chief_engineer_assignment\`）は記載の通り該当する値を返してください。

{
  "project_name": "工事名称（注文書等に記載があれば）",
  "project_content": "工事内容",
  "project_location": "工事場所",
  "sub_company_name": "下請業者の商号又は名称",
  "sub_company_address": "下請業者の本社住所（郵便番号・電話番号含む）",
  "sub_company_representative": "下請業者の代表者名",
  "sub_contract_date": "下請契約日 例: 令和8年2月20日",
  "sub_contract_period_start": "下請工期（自）例: 令和8年3月23日",
  "sub_contract_period_end": "下請工期（至）例: 令和8年8月10日",
  "sub_work_content": "担当工事内容の詳細",
  "sub_license_type": "建設業許可業種 例: とび・土工工事業",
  "sub_license_number": "建設業許可番号 例: 4 第 15531号",
  "sub_license_expiry": "建設業許可有効期限 例: 令和8年3月31日",
  "sub_license_minister_gov": "大臣 または 知事",
  "sub_license_class": "特定 または 一般",
  "sub_health_insurance": "加入 / 未加入 / 適用除外",
  "sub_pension_insurance": "加入 / 未加入 / 適用除外",
  "sub_employment_insurance": "加入 / 未加入 / 適用除外",
  "sub_health_branch": "健康保険の営業所名（事業所整理記号等）",
  "sub_pension_branch": "厚生年金保険の営業所名（事業所整理記号等）",
  "sub_employment_number": "雇用保険番号",
  "sub_site_manager_name": "現場代理人氏名",
  "sub_chief_engineer_name": "主任技術者氏名",
  "sub_chief_engineer_qualification": "主任技術者の資格内容 例: 1級土木施工管理技士、10年以上の実務経験",
  "sub_chief_engineer_assignment": "専任 または 非専任",
  "sub_safety_officer_name": "安全衛生責任者氏名",
  "sub_safety_supervisor_name": "安全衛生推進者氏名",
  "sub_employment_manager_name": "雇用管理責任者氏名",
  "sub_specialist_engineer_name": "専門技術者氏名"
}

JSONのみを返してください。説明文は不要です。`,
    });

    const message = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 2048,
      messages: [
        {
          role: "user",
          content: contentParts,
        },
      ],
    });

    const responseText =
      message.content[0].type === "text" ? message.content[0].text : "";

    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return Response.json(
        { error: "情報の抽出に失敗しました" },
        { status: 500 }
      );
    }

    const extractedData = JSON.parse(jsonMatch[0]);
    return Response.json({ data: extractedData });
  } catch (error) {
    console.error("Extract error:", error);
    return Response.json(
      { error: "サーバーエラーが発生しました" },
      { status: 500 }
    );
  }
}
