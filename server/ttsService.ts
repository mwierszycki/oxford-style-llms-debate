import { GoogleGenAI } from '@google/genai';
import type { SpeakerRole } from '../src/types/debate.ts';

// Dedicated module-scope TTS client using v1beta (SDK 3.0+ defaults to v1,
// which rejects speechMetadata and speechConfig with 400 INVALID_ARGUMENT).
export const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const TTS_MODEL = 'gemini-3.8-flash-lite-tts';

export interface VoiceProfile {
  voiceName: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
  style: string;
}

export function getVoiceProfile(
  speakerId: string,
  role: SpeakerRole,
  language = 'Polski'
): VoiceProfile {
  const lang = language.trim() || 'Polski';
  if (role === 'chair' || speakerId === 'chair') {
    return {
      voiceName: 'Charon',
      style: `Dignified, calm, authoritative Oxford debate moderator speaking fluent ${lang}`,
    };
  }
  if (role === 'judge' || speakerId === 'judge') {
    return {
      voiceName: 'Fenrir',
      style: `Measured, analytical, impartial senior debate judge speaking clear ${lang}`,
    };
  }
  if (role === 'secretary' || speakerId === 'secretary') {
    return {
      voiceName: 'Kore',
      style: `Crisp, neutral, formal timekeeper speaking ${lang}`,
    };
  }

  const num = Number(speakerId.match(/_(\d)$/)?.[1] ?? '1');
  if (role === 'proposition') {
    return num % 2 === 1
      ? {
          voiceName: 'Kore',
          style: `Persuasive, articulate, composed Oxford debater speaking natural fluent ${lang}`,
        }
      : {
          voiceName: 'Puck',
          style: `Confident, engaging, clear Oxford debater speaking natural fluent ${lang}`,
        };
  }

  return num % 2 === 1
    ? {
        voiceName: 'Zephyr',
        style: `Sharp, eloquent, assured Oxford opposition debater speaking natural fluent ${lang}`,
      }
    : {
        voiceName: 'Charon',
        style: `Firm, analytical, composed Oxford opposition debater speaking natural fluent ${lang}`,
      };
}

function sanitizeForSpeech(text: string): string {
  return text
    .replace(/[*_`#]/g, '')
    .replace(/\[(\d+)\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitIntoChunks(text: string, maxChars = 1400): string[] {
  const clean = sanitizeForSpeech(text);
  if (clean.length <= maxChars) return [clean];

  const sentences = clean.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (sentence.length > maxChars) {
      if (current) {
        chunks.push(current.trim());
        current = '';
      }
      for (let i = 0; i < sentence.length; i += maxChars) {
        chunks.push(sentence.slice(i, i + maxChars).trim());
      }
      continue;
    }

    if (current.length + sentence.length + 1 > maxChars) {
      if (current) chunks.push(current.trim());
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

function findDataChunkOffset(wav: Buffer): number {
  // Standard WAV header has "data" at offset 36 (44-byte header),
  // but scan safely in case extra metadata chunks precede "data".
  const idx = wav.indexOf(Buffer.from('data', 'ascii'), 12);
  return idx !== -1 ? idx : 36;
}

function concatenateWavBuffers(wavs: Buffer[]): Buffer {
  if (wavs.length === 1) return wavs[0];

  const first = wavs[0];
  const firstDataOffset = findDataChunkOffset(first);
  const headerLength = firstDataOffset + 8;
  const header = Buffer.from(first.subarray(0, headerLength));

  const pcmParts: Buffer[] = [];
  let totalPcmBytes = 0;

  for (const wav of wavs) {
    const dataOffset = findDataChunkOffset(wav);
    const pcmStart = dataOffset + 8;
    const pcm = wav.subarray(pcmStart);
    pcmParts.push(pcm);
    totalPcmBytes += pcm.length;
  }

  // Update RIFF chunk size (offset 4) and data chunk size (firstDataOffset + 4)
  header.writeUInt32LE(headerLength - 8 + totalPcmBytes, 4);
  header.writeUInt32LE(totalPcmBytes, firstDataOffset + 4);

  return Buffer.concat([header, ...pcmParts]);
}

async function synthesizeChunk(text: string, profile: VoiceProfile): Promise<Buffer> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error(
      'Brak klucza GEMINI_API_KEY po stronie serwera. Sprawdź panel Settings > Secrets.'
    );
  }

  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await ttsAi.models.generateContent({
        model: TTS_MODEL,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: {
                  style: profile.style,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: profile.voiceName },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        throw new Error('Model Gemini TTS nie zwrócił danych audio.');
      }

      return Buffer.from(base64Audio, 'base64');
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      const retryable = msg.includes('500') || msg.includes('503') || msg.includes('overloaded');
      if (retryable && attempt === 0) {
        await new Promise((r) => setTimeout(r, 1000));
        continue;
      }
      throw err;
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error('Błąd syntezy mowy Gemini TTS.');
}

export async function generateSpeechWav(params: {
  text: string;
  speakerId: string;
  role: SpeakerRole;
  language?: string;
}): Promise<{ wav: Buffer; voiceName: string; model: string }> {
  const profile = getVoiceProfile(params.speakerId, params.role, params.language);
  const chunks = splitIntoChunks(params.text, 1400);

  // Synthesize chunks with controlled concurrency (2 at a time) preserving order
  const results: Buffer[] = new Array(chunks.length);
  for (let i = 0; i < chunks.length; i += 2) {
    const batch = chunks.slice(i, i + 2);
    const synthesized = await Promise.all(
      batch.map((chunk) => synthesizeChunk(chunk, profile))
    );
    for (let j = 0; j < synthesized.length; j++) {
      results[i + j] = synthesized[j];
    }
  }

  return {
    wav: concatenateWavBuffers(results),
    voiceName: profile.voiceName,
    model: TTS_MODEL,
  };
}
