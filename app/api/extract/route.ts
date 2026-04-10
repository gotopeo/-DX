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

    // Build content array for Claude API
    const contentParts: Anthropic.MessageParam["content"] = [];

    for (const file of files) {
      const arrayBuffer = await file.arrayBuffer();
      const base64 = Buffer.from(arrayBuffer).toString("base64");
      const mediaType = file.type as "image/jpeg" | "image/png" | "image/gif" | "image/webp" | "application/pdf";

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
      text: `アップロードされた書類（注文書、建設業許可証、請負契約書等）から、施工体制台帳の作成に必要な情報を抽出してください。

以下のJSON形式で返してください。情報が書類に記載されていない場合は空文字 "" としてください。

{
  "project_name": "工事名称",
  "project_content": "工事内容",
  "project_location": "工事場所",
  "client_name": "発注者名",
  "client_address": "発注者住所",
  "contract_period_start": "工期（自）例: 令和6年4月1日",
  "contract_period_end": "工期（至）例: 令和6年12月31日",
  "contract_amount": "請負代金額（税込）例: 10,000,000円",
  "contractor_name": "施工業者名（元請）",
  "contractor_address": "施工業者住所",
  "contractor_representative": "施工業者代表者名",
  "license_number": "建設業許可番号 例: 国土交通大臣許可（特-○）第○○○○○号",
  "license_type": "許可業種 例: 土木工事業、建築工事業",
  "license_expiry": "建設業許可有効期限 例: 令和8年3月31日",
  "health_insurance": "健康保険加入状況 例: 加入・未加入・適用除外",
  "pension_insurance": "厚生年金保険加入状況 例: 加入・未加入・適用除外",
  "employment_insurance": "雇用保険加入状況 例: 加入・未加入・適用除外",
  "chief_engineer_name": "主任技術者名（または監理技術者名）",
  "chief_engineer_qualification": "主任技術者の資格・免許 例: 1級土木施工管理技士",
  "engineer_type": "技術者種別 例: 主任技術者・監理技術者"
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

    // Extract JSON from response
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
