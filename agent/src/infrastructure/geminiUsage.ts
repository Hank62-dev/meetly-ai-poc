import type { GenerateContentResponse } from '@google/genai';
import type { ModelCall } from '../application/meetingMetrics.ts';

/** Đếm mỗi lần gọi Gemini, kể cả lần lỗi vì vẫn tính vào quota. */
export async function counted(
  purpose: ModelCall['purpose'],
  model: string,
  onCall: (call: ModelCall) => void,
  call: () => Promise<GenerateContentResponse>,
): Promise<GenerateContentResponse> {
  try {
    const response = await call();
    const usage = response.usageMetadata;
    onCall({
      purpose,
      model,
      ok: true,
      inputTokens: usage?.promptTokenCount,
      outputTokens: (usage?.candidatesTokenCount ?? 0) + (usage?.thoughtsTokenCount ?? 0),
    });
    return response;
  } catch (error) {
    onCall({ purpose, model, ok: false });
    throw error;
  }
}
