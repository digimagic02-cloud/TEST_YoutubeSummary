import { NextRequest, NextResponse } from "next/server";
import { YoutubeTranscript } from "youtube-transcript";
import { GoogleGenerativeAI } from "@google/generative-ai";

function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=)([^&]+)/,
    /(?:youtu\.be\/)([^?&]+)/,
    /(?:youtube\.com\/shorts\/)([^?&]+)/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export async function POST(req: NextRequest) {
  const { url, apiKey } = await req.json();

  if (!url || !apiKey) {
    return NextResponse.json(
      { error: "url과 apiKey가 필요합니다." },
      { status: 400 }
    );
  }

  const videoId = extractVideoId(url);
  if (!videoId) {
    return NextResponse.json(
      { error: "유효한 유튜브 URL이 아닙니다." },
      { status: 400 }
    );
  }

  let transcriptText: string;
  try {
    const transcript = await YoutubeTranscript.fetchTranscript(videoId);
    transcriptText = transcript.map((t) => t.text).join(" ");
  } catch {
    return NextResponse.json(
      { error: "이 영상의 자막을 가져올 수 없습니다. 자막이 없는 영상일 수 있습니다." },
      { status: 422 }
    );
  }

  if (!transcriptText.trim()) {
    return NextResponse.json(
      { error: "자막 내용이 비어 있습니다." },
      { status: 422 }
    );
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `다음은 유튜브 영상의 자막 스크립트입니다. 이 내용을 책의 한 챕터처럼 읽기 좋게 정리해 주세요.

요구사항:
- 전체 결과물은 한국어 기준 14,000자를 넘지 않아야 합니다.
- 책처럼 소제목(섹션)을 나누고, 자연스러운 문장으로 풀어서 정리하세요.
- 핵심 내용과 논지의 흐름이 유지되도록 요약하되, 단순 나열이 아닌 서술형으로 작성하세요.
- 불필요한 추임새, 광고, 인사말 등은 제외하세요.

스크립트:
${transcriptText}`;

    const result = await model.generateContent(prompt);
    const summary = result.response.text();

    return NextResponse.json({ summary, length: summary.length });
  } catch (err) {
    const message = err instanceof Error ? err.message : "요약 생성 중 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
