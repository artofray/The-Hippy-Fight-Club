import type { Character, CommentaryLine } from '../types/studio';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || `Request failed (${response.status})`);
  }
  return payload as T;
}

export function getDownloadUrl(mediaUrl: string): string {
  if (mediaUrl.startsWith('/api/media/')) {
    return `${mediaUrl}${mediaUrl.includes('?') ? '&' : '?'}download=1`;
  }
  return mediaUrl;
}

export async function generateModelSheet(
  fighter: Character,
  resolution: '1K' | '2K' = '1K',
  format: 'turnaround' | 'portrait' = 'turnaround'
): Promise<{ mediaId: string; imageUrl: string; resolution: string; aspectRatio: string }> {
  return postJson('/api/model-sheet', { fighter, resolution, format });
}

export async function sculptEditModelSheet(
  imageUrl: string,
  instruction: string,
  fighterName: string
): Promise<{ mediaId: string; imageUrl: string }> {
  return postJson('/api/sculpt-edit', { imageUrl, instruction, fighterName });
}

export async function renderFinisherVideo(params: {
  winner: Character;
  opponent?: Character;
  duration: '6s' | '10s';
  winnerImageUrl?: string;
  opponentImageUrl?: string;
}): Promise<{ mediaId: string; videoUrl: string; interactionId: string; duration: string }> {
  return postJson('/api/finisher-video', params);
}

export async function extendFinisherVideo(params: {
  interactionId: string;
  continuationPrompt?: string;
  title?: string;
}): Promise<{ mediaId: string; videoUrl: string; interactionId: string; duration: string }> {
  return postJson('/api/extend-video', params);
}

export async function generateCommentary(params: {
  winner: Character;
  opponent?: Character;
  context: 'intro' | 'finisher';
}): Promise<{ mediaId: string; audioUrl: string; script: CommentaryLine[] }> {
  return postJson('/api/commentary', params);
}

export async function generateEntranceMusic(
  fighter: Character
): Promise<{ mediaId: string; audioUrl: string; lyrics: string; mimeType: string }> {
  return postJson('/api/entrance-music', { fighter });
}

export async function mintRandomFighter(params: {
  divisionBias: string;
  customTheme: string;
}): Promise<{ fighter: Character }> {
  return postJson('/api/mint-fighter', params);
}
