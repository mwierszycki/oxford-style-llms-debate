import type { SpeakerRole } from '../types/debate';

interface CachedAudio {
  url: string;
  voiceName: string;
  model: string;
}

const audioCache = new Map<string, CachedAudio>();
let activeAudio: HTMLAudioElement | null = null;
let activeController: AbortController | null = null;

export function stopAudioPlayback(): void {
  if (activeController) {
    activeController.abort();
    activeController = null;
  }
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
}

export function getCachedAudio(entryId: string): CachedAudio | undefined {
  return audioCache.get(entryId);
}

export async function synthesizeAndPlayEntry(params: {
  entryId: string;
  text: string;
  speakerId: string;
  role: SpeakerRole;
  language?: string;
  onReady?: (info: CachedAudio) => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}): Promise<CachedAudio | null> {
  stopAudioPlayback();

  let cached = audioCache.get(params.entryId);

  if (!cached) {
    const controller = new AbortController();
    activeController = controller;

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: params.text,
          speakerId: params.speakerId,
          role: params.role,
          language: params.language,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let errorMsg = `Błąd syntezy mowy (${response.status})`;
        try {
          const data = await response.json();
          if (data?.error) errorMsg = data.error;
        } catch {
          // ignore non-json error
        }
        throw new Error(errorMsg);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const voiceName = response.headers.get('X-TTS-Voice') || 'Kore';
      const model = response.headers.get('X-TTS-Model') || 'gemini-3.8-flash-lite-tts';

      cached = { url, voiceName, model };
      audioCache.set(params.entryId, cached);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return null;
      }
      const message =
        err instanceof Error ? err.message : 'Nie udało się wygenerować nagrania Gemini TTS.';
      params.onError?.(message);
      return null;
    } finally {
      if (activeController === controller) {
        activeController = null;
      }
    }
  }

  params.onReady?.(cached);

  const audio = new Audio(cached.url);
  activeAudio = audio;

  audio.onended = () => {
    if (activeAudio === audio) {
      activeAudio = null;
    }
    params.onEnd?.();
  };

  audio.onerror = () => {
    if (activeAudio === audio) {
      activeAudio = null;
    }
    params.onError?.('Nie udało się odtworzyć pliku audio.');
  };

  try {
    await audio.play();
  } catch (err) {
    if (activeAudio === audio) {
      activeAudio = null;
    }
    params.onError?.(
      err instanceof Error ? err.message : 'Przeglądarka zablokowała odtwarzanie audio.'
    );
    return null;
  }

  return cached;
}

export function clearAudioCache(): void {
  stopAudioPlayback();
  for (const item of audioCache.values()) {
    URL.revokeObjectURL(item.url);
  }
  audioCache.clear();
}
