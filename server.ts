import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Shared server-side Gemini clients
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Gemini 3.8 TTS (speechMetadata / speechConfig)
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface StoredMedia {
  buffer: Buffer;
  mimeType: string;
  filename: string;
  createdAt: number;
}

const MAX_MEDIA_ITEMS = 60;
const mediaStore = new Map<string, StoredMedia>();

function saveMedia(buffer: Buffer, mimeType: string, filename: string): string {
  const id = crypto.randomUUID();
  mediaStore.set(id, { buffer, mimeType, filename, createdAt: Date.now() });
  if (mediaStore.size > MAX_MEDIA_ITEMS) {
    const oldestKey = mediaStore.keys().next().value;
    if (oldestKey) {
      mediaStore.delete(oldestKey);
    }
  }
  return id;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403') || lower.includes('api key')) {
    return {
      status: 403,
      message: 'API key authorization failed. Please select or verify your Gemini API key in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Quota exceeded for this model. Select a billing-enabled Gemini API key in Settings > Secrets to use high-res image, video, and music models.',
    };
  }
  if (lower.includes('safety') || lower.includes('blocked') || lower.includes('policy')) {
    return {
      status: 422,
      message: 'The claymation prompt was filtered by safety checks. Try adjusting the phrasing to emphasize stylized stop-motion plasticine slapstick.',
    };
  }
  return {
    status: 500,
    message: raw || 'An unexpected studio generation error occurred.',
  };
}

async function resolveImageToInlineData(imageRef?: string): Promise<{ data: string; mimeType: string } | null> {
  if (!imageRef || typeof imageRef !== 'string') return null;

  // Case 1: Local server media store URL (/api/media/<uuid>)
  if (imageRef.startsWith('/api/media/')) {
    const mediaId = imageRef.replace('/api/media/', '').split('?')[0];
    const stored = mediaStore.get(mediaId);
    if (stored && stored.mimeType.startsWith('image/')) {
      return {
        data: stored.buffer.toString('base64'),
        mimeType: stored.mimeType,
      };
    }
    return null;
  }

  // Case 2: Data URL (data:image/...;base64,...)
  const dataUrlMatch = imageRef.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (dataUrlMatch) {
    return { mimeType: dataUrlMatch[1], data: dataUrlMatch[2] };
  }

  // Case 3: Bundled static claymation asset (/src/assets/images/...)
  if (imageRef.startsWith('/src/assets/images/')) {
    const safeName = path.basename(imageRef);
    const fullPath = path.join(__dirname, 'src', 'assets', 'images', safeName);
    try {
      const buf = await fs.readFile(fullPath);
      const ext = path.extname(safeName).toLowerCase();
      const mimeType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      return { data: buf.toString('base64'), mimeType };
    } catch {
      return null;
    }
  }

  return null;
}

interface FighterInput {
  id?: string;
  name: string;
  subtitle: string;
  division?: string;
  aesthetic: string;
  visualDetails: string[];
  finishingMove: {
    name: string;
    description: string;
  };
  musicStyle?: string;
}

const app = express();
app.use(express.json({ limit: '25mb' }));

// Stream stored media with HTTP Range support for smooth video/audio playback + downloads
app.get('/api/media/:id', (req: Request, res: Response) => {
  const item = mediaStore.get(req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Media asset expired or not found. Regenerate it in the studio.' });
    return;
  }

  const total = item.buffer.length;
  res.setHeader('Content-Type', item.mimeType);
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'public, max-age=3600');

  if (req.query.download === '1') {
    res.setHeader('Content-Disposition', `attachment; filename="${item.filename}"`);
  }

  const range = req.headers.range;
  if (range) {
    const match = range.match(/bytes=(\d+)-(\d*)/);
    if (match) {
      const start = Number(match[1]);
      const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
      if (start >= total || start > end) {
        res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
        return;
      }
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Length', String(end - start + 1));
      res.end(item.buffer.subarray(start, end + 1));
      return;
    }
  }

  res.setHeader('Content-Length', String(total));
  res.end(item.buffer);
});

// 1. High-Res 3D Claymation Turnaround Model Sheet (gemini-nano-banana-2.1)
app.post('/api/model-sheet', async (req: Request, res: Response) => {
  try {
    const { fighter, resolution = '1K', format = 'turnaround' } = req.body as {
      fighter?: FighterInput;
      resolution?: '1K' | '2K';
      format?: 'turnaround' | 'portrait';
    };

    if (!fighter?.name) {
      res.status(400).json({ error: 'Fighter data is required.' });
      return;
    }

    const safeResolution = resolution === '2K' ? '2K' : '1K';
    const aspectRatio = format === 'turnaround' ? '16:9' : '1:1';
    const layoutDirective =
      format === 'turnaround'
        ? 'A professional stop-motion claymation character turnaround model sheet showing front view, side profile view, and back view side-by-side on a clean matte studio sculpting table, plus a small close-up head sculpt inset.'
        : 'A dramatic 3D stop-motion claymation collectible fighter card studio portrait framed waist-up inside a late-90s claymation soundstage.';

    const prompt = `${layoutDirective}
Subject: ${fighter.name} ("${fighter.subtitle}"), a stylized handmade plasticine claymation parody puppet for a late-90s claymation wrestling TV broadcast.
Clay Aesthetic: ${fighter.aesthetic}
Sculpting & Visual Details: ${(fighter.visualDetails || []).join(' ')}
Craftsmanship: Authentic stop-motion plasticine clay with visible sculptor thumbprints, hand-tooled seams, miniature fabric/mesh textures pressed into wet clay, subtle matte wax sheen, and miniature studio rim lighting. Neutral dark charcoal soundstage cyclorama backdrop. Strictly stylized handmade clay puppet caricature.`;

    const response = await ai.models.generateContent({
      model: 'gemini-nano-banana-2.1',
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          aspectRatio,
          imageSize: safeResolution,
        },
      },
    });

    let imageData: string | null = null;
    let mimeType = 'image/png';
    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.inlineData?.data) {
        imageData = part.inlineData.data;
        mimeType = part.inlineData.mimeType || 'image/png';
        break;
      }
    }

    if (!imageData) {
      res.status(502).json({ error: 'No image data returned from model.' });
      return;
    }

    const ext = mimeType.includes('jpeg') ? 'jpg' : 'png';
    const slug = fighter.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const mediaId = saveMedia(Buffer.from(imageData, 'base64'), mimeType, `${slug}-model-sheet.${ext}`);

    res.json({
      mediaId,
      imageUrl: `/api/media/${mediaId}`,
      resolution: safeResolution,
      aspectRatio,
    });
  } catch (err) {
    console.error('[model-sheet]', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 2. Sculpt Edit Existing Claymation Model Sheet (gemini-nano-banana-2.1 image-to-image)
app.post('/api/sculpt-edit', async (req: Request, res: Response) => {
  try {
    const { imageUrl, instruction, fighterName } = req.body as {
      imageUrl?: string;
      instruction?: string;
      fighterName?: string;
    };

    if (!imageUrl || !instruction?.trim()) {
      res.status(400).json({ error: 'Both a source model sheet and a sculpt edit instruction are required.' });
      return;
    }

    const inline = await resolveImageToInlineData(imageUrl);
    if (!inline) {
      res.status(400).json({ error: 'Source model sheet could not be loaded. Regenerate the sheet first.' });
      return;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-nano-banana-2.1',
      contents: {
        parts: [
          {
            inlineData: {
              data: inline.data,
              mimeType: inline.mimeType,
            },
          },
          {
            text: `Edit this handmade 3D stop-motion claymation model sheet of ${fighterName || 'the fighter'}. Apply this exact sculpting change while preserving the late-90s plasticine clay texture, thumbprints, and studio lighting: ${instruction.trim()}`,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: '16:9',
          imageSize: '1K',
        },
      },
    });

    let imageData: string | null = null;
    let mimeType = 'image/png';
    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.inlineData?.data) {
        imageData = part.inlineData.data;
        mimeType = part.inlineData.mimeType || 'image/png';
        break;
      }
    }

    if (!imageData) {
      res.status(502).json({ error: 'Sculpt edit returned no image data.' });
      return;
    }

    const ext = mimeType.includes('jpeg') ? 'jpg' : 'png';
    const slug = (fighterName || 'fighter').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const mediaId = saveMedia(Buffer.from(imageData, 'base64'), mimeType, `${slug}-sculpt-edit.${ext}`);

    res.json({
      mediaId,
      imageUrl: `/api/media/${mediaId}`,
    });
  } catch (err) {
    console.error('[sculpt-edit]', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 3. Real Claymation Finishing Move Video Clip (gemini-omni-1.2-flash via Interactions API)
app.post('/api/finisher-video', async (req: Request, res: Response) => {
  try {
    const {
      winner,
      opponent,
      duration = '6s',
      winnerImageUrl,
      opponentImageUrl,
    } = req.body as {
      winner?: FighterInput;
      opponent?: FighterInput;
      duration?: '6s' | '10s';
      winnerImageUrl?: string;
      opponentImageUrl?: string;
    };

    if (!winner?.name) {
      res.status(400).json({ error: 'Winner fighter details are required.' });
      return;
    }

    const safeDuration = duration === '10s' ? '10s' : '6s';
    const winnerRef = await resolveImageToInlineData(winnerImageUrl);
    const opponentRef = opponent ? await resolveImageToInlineData(opponentImageUrl) : null;

    const opponentClause = opponent
      ? `Their opponent in the blue corner is a handmade claymation puppet of ${opponent.name} (${opponent.subtitle}, aesthetic: ${opponent.aesthetic}).`
      : 'Their opponent is a generic grumpy claymation rival puppet in wrestling trunks.';

    const promptText = `A hilarious late-90s stop-motion claymation wrestling TV broadcast clip shot at chunky 12fps stop-motion cadence inside a miniature clay wrestling ring with overhead studio spotlights and cheering clay crowd silhouettes.
Red corner star puppet: ${winner.name} (${winner.subtitle}). Visual look: ${winner.aesthetic}. ${(winner.visualDetails || []).slice(0, 2).join(' ')}
${opponentClause}
Action sequence — Signature Slapstick Finishing Move "${winner.finishingMove.name}": ${winner.finishingMove.description}
Visual style: 100% handmade plasticine clay puppets with visible thumbprints, wobbly stop-motion movement, comical over-the-top slapstick cartoon physics (squishing, melting into colorful tie-dye clay goo, flattening like dough, or bursting into harmless plasticine crumbs and coiled copper armature wire). Dynamic handheld TV broadcast camera zoom on impact. Comedic animated puppet parody, no realistic blood or gore.`;

    const inputParts: Array<
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [];

    if (winnerRef) {
      inputParts.push({
        type: 'image',
        mime_type: winnerRef.mimeType,
        data: winnerRef.data,
      });
    }
    if (opponentRef) {
      inputParts.push({
        type: 'image',
        mime_type: opponentRef.mimeType,
        data: opponentRef.data,
      });
    }
    inputParts.push({
      type: 'text',
      text:
        winnerRef && opponentRef
          ? `Use the first reference image as the visual design for ${winner.name} and the second reference image as the visual design for ${opponent?.name}. ${promptText}`
          : winnerRef
            ? `Use the reference image as the exact claymation puppet design for ${winner.name}. ${promptText}`
            : promptText,
    });

    const interaction = await ai.interactions.create(
      {
        model: 'gemini-omni-1.2-flash',
        input: inputParts,
        background: false,
        store: true,
        stream: false,
        response_format: {
          type: 'video',
          aspect_ratio: '16:9',
          duration: safeDuration,
          resolution: '720p',
        },
      },
      { timeout: 300000 }
    );

    const videoPart = interaction.output_video;
    if (!videoPart?.data && !videoPart?.uri) {
      res.status(502).json({ error: 'Video model completed without returning video output.' });
      return;
    }

    let videoBuffer: Buffer;
    const mimeType = videoPart.mime_type || 'video/mp4';

    if (videoPart.data) {
      videoBuffer = Buffer.from(videoPart.data, 'base64');
    } else if (videoPart.uri) {
      const fetched = await fetch(videoPart.uri, {
        headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY || '' },
      });
      if (!fetched.ok) {
        throw new Error(`Failed to fetch generated video clip (${fetched.status}).`);
      }
      videoBuffer = Buffer.from(await fetched.arrayBuffer());
    } else {
      throw new Error('Empty video payload.');
    }

    const slug = `${winner.name}-${winner.finishingMove.name}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const mediaId = saveMedia(videoBuffer, mimeType, `${slug}.mp4`);

    res.json({
      mediaId,
      videoUrl: `/api/media/${mediaId}`,
      interactionId: interaction.id,
      duration: safeDuration,
    });
  } catch (err) {
    console.error('[finisher-video]', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 4. Extend an Existing Finisher Video Clip (gemini-omni-1.2-flash multi-turn extension)
app.post('/api/extend-video', async (req: Request, res: Response) => {
  try {
    const { interactionId, continuationPrompt, title } = req.body as {
      interactionId?: string;
      continuationPrompt?: string;
      title?: string;
    };

    if (!interactionId) {
      res.status(400).json({ error: 'Previous video interaction ID is required to extend a clip.' });
      return;
    }

    const prompt =
      continuationPrompt?.trim() ||
      'Continue the stop-motion claymation wrestling broadcast: the victorious clay fighter strikes a triumphant pose on the top turnbuckle as clay confetti rains down and the miniature audience cheers wildly.';

    const interaction = await ai.interactions.create(
      {
        model: 'gemini-omni-1.2-flash',
        previous_interaction_id: interactionId,
        input: prompt,
        background: false,
        store: true,
        stream: false,
        response_format: {
          type: 'video',
          duration: '6s',
        },
      },
      { timeout: 300000 }
    );

    const videoPart = interaction.output_video;
    if (!videoPart?.data && !videoPart?.uri) {
      res.status(502).json({ error: 'Video extension returned no video data.' });
      return;
    }

    let videoBuffer: Buffer;
    const mimeType = videoPart.mime_type || 'video/mp4';

    if (videoPart.data) {
      videoBuffer = Buffer.from(videoPart.data, 'base64');
    } else if (videoPart.uri) {
      const fetched = await fetch(videoPart.uri, {
        headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY || '' },
      });
      if (!fetched.ok) {
        throw new Error(`Failed to fetch extended video (${fetched.status}).`);
      }
      videoBuffer = Buffer.from(await fetched.arrayBuffer());
    } else {
      throw new Error('Empty extended video payload.');
    }

    const slug = (title || 'hfc-extended').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const mediaId = saveMedia(videoBuffer, mimeType, `${slug}-extended.mp4`);

    res.json({
      mediaId,
      videoUrl: `/api/media/${mediaId}`,
      interactionId: interaction.id,
      duration: '6s',
    });
  } catch (err) {
    console.error('[extend-video]', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 5. Dual-Announcer Fight Commentary Audio (gemini-4-hydrogen script + gemini-3.8-flash-tts dual-speaker WAV)
app.post('/api/commentary', async (req: Request, res: Response) => {
  try {
    const { winner, opponent, context = 'finisher' } = req.body as {
      winner?: FighterInput;
      opponent?: FighterInput;
      context?: 'intro' | 'finisher';
    };

    if (!winner?.name) {
      res.status(400).json({ error: 'Fighter info is required to generate commentary.' });
      return;
    }

    const opponentDesc = opponent
      ? `${opponent.name} (${opponent.subtitle})`
      : 'a stunned rival in the opposite corner';

    const scriptPrompt =
      context === 'intro'
        ? `Write a punchy, hilarious 6-line late-90s claymation wrestling TV broadcast pre-fight desk banter introducing ${winner.name} (${winner.subtitle}) facing ${opponentDesc}.`
        : `Write a punchy, hilarious 6-line late-90s claymation wrestling TV broadcast play-by-play call of ${winner.name} (${winner.subtitle}) unleashing their signature claymation finishing move "${winner.finishingMove.name}" (${winner.finishingMove.description}) on ${opponentDesc}!`;

    const scriptResp = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `${scriptPrompt}
Two announcers:
- Johnny: Hyper-energetic 90s cable wrestling play-by-play hype announcer.
- Nick: Dry, deadpan claymation physics & pop-culture color commentator who gets weirdly delighted by squished plasticine.
Include natural scripted vocal tags sparingly like <laugh>, <gasp>, <breath>, |yeah|, or |mhm| inside the dialogue so the dual-speaker voice actors sound live on-air. Keep each line concise (1 to 2 crisp sentences). Strictly alternate speakers starting with Johnny.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              speaker: {
                type: Type.STRING,
                description: 'Must be exactly "Johnny" or "Nick".',
              },
              style: {
                type: Type.STRING,
                description: 'Short vocal delivery cue, e.g. "Excited ringside play-by-play" or "Dry sarcastic broadcast analyst".',
              },
              line: {
                type: Type.STRING,
                description: 'Spoken broadcast line with optional <laugh>, <gasp>, <breath>, |yeah| cues.',
              },
            },
            required: ['speaker', 'style', 'line'],
          },
        },
      },
    });

    const parsedScript = JSON.parse((scriptResp.text ?? '[]').trim()) as Array<{
      speaker: string;
      style: string;
      line: string;
    }>;

    const normalizedScript = parsedScript
      .filter((entry) => entry && entry.line)
      .slice(0, 6)
      .map((entry, idx) => ({
        speaker: entry.speaker === 'Nick' || idx % 2 === 1 ? 'Nick' : 'Johnny',
        style:
          entry.style ||
          (idx % 2 === 0
            ? 'High-energy 90s TV wrestling play-by-play host'
            : 'Dry sarcastic claymation color commentator'),
        line: entry.line.trim(),
      }));

    if (normalizedScript.length === 0) {
      throw new Error('Failed to script announcer commentary.');
    }

    const ttsParts = normalizedScript.map((item) => ({
      text: `${item.speaker}: ${item.line}`,
      speechMetadata: {
        speaker: item.speaker,
        style: item.style,
      },
    }));

    const ttsResponse = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-tts',
      contents: [
        {
          role: 'user',
          parts: ttsParts,
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          multiSpeakerVoiceConfig: {
            speakerVoiceConfigs: [
              {
                speaker: 'Johnny',
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Fenrir' },
                },
              },
              {
                speaker: 'Nick',
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Charon' },
                },
              },
            ],
          },
        },
      },
    });

    let base64Audio: string | undefined;
    for (const part of ttsResponse.candidates?.[0]?.content?.parts ?? []) {
      if (part.inlineData?.data) {
        base64Audio = part.inlineData.data;
        break;
      }
    }

    if (!base64Audio) {
      res.status(502).json({ error: 'Dual-announcer TTS returned no audio data.' });
      return;
    }

    const wavBuffer = Buffer.from(base64Audio, 'base64');
    const slug = `${winner.name}-commentary`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const mediaId = saveMedia(wavBuffer, 'audio/wav', `${slug}.wav`);

    res.json({
      mediaId,
      audioUrl: `/api/media/${mediaId}`,
      script: normalizedScript,
    });
  } catch (err) {
    console.error('[commentary]', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 6. Custom Arena Entrance Music Track (lyria-3-clip-preview)
app.post('/api/entrance-music', async (req: Request, res: Response) => {
  try {
    const { fighter } = req.body as { fighter?: FighterInput };
    if (!fighter?.name) {
      res.status(400).json({ error: 'Fighter data is required to generate an entrance track.' });
      return;
    }

    const musicPrompt = `Generate a punchy 30-second late-90s claymation wrestling arena entrance theme song for "${fighter.name} — ${fighter.subtitle}".
Musical direction: ${fighter.musicStyle || 'Fuzzy retro 70s psychedelic rock fused with gritty 90s wrestling arena drums and cowbell.'}
Mood: Crowd-pumping ring walkout energy, unmistakable hook, bold bassline, and comedic arena swagger.`;

    const responseStream = await ai.models.generateContentStream({
      model: 'lyria-3-clip-preview',
      contents: musicPrompt,
    });

    const audioChunks: Buffer[] = [];
    let lyrics = '';
    let mimeType = 'audio/mpeg';

    for await (const chunk of responseStream) {
      const parts = chunk.candidates?.[0]?.content?.parts;
      if (!parts) continue;
      for (const part of parts) {
        if (part.inlineData?.data) {
          if (audioChunks.length === 0 && part.inlineData.mimeType) {
            mimeType = part.inlineData.mimeType;
          }
          audioChunks.push(Buffer.from(part.inlineData.data, 'base64'));
        }
        if (part.text) {
          lyrics += part.text;
        }
      }
    }

    if (audioChunks.length === 0) {
      res.status(502).json({ error: 'Music generation returned no audio stream.' });
      return;
    }

    const audioBuffer = Buffer.concat(audioChunks);
    const ext = mimeType.includes('wav') ? 'wav' : 'mp3';
    const slug = fighter.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const mediaId = saveMedia(audioBuffer, mimeType, `${slug}-entrance-theme.${ext}`);

    res.json({
      mediaId,
      audioUrl: `/api/media/${mediaId}`,
      lyrics: lyrics.trim(),
      mimeType,
    });
  } catch (err) {
    console.error('[entrance-music]', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 7. Random Trait S-NFT Fighter Forge (gemini-4-hydrogen structured JSON)
app.post('/api/mint-fighter', async (req: Request, res: Response) => {
  try {
    const { divisionBias = 'any', customTheme = '' } = req.body as {
      divisionBias?: string;
      customTheme?: string;
    };

    const biasText =
      divisionBias === 'greenbacks'
        ? 'Greenbacks / Weedland cosmic counterculture original'
        : divisionBias === 'legends'
          ? '1960s/70s psychedelic music festival icon archetype'
          : divisionBias === 'rivals'
            ? 'Absurd talk-show / media mogul / corporate villain parody archetype'
            : 'Any wild Hippy Fight Club archetype (cosmic hippy, psychedelic rock mystic, mutant mascot, or smug media mogul parody)';

    const extraPrompt = customTheme.trim() ? `Incorporate this user theme twist: "${customTheme.trim()}".` : '';

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Generate one completely original, hilarious randomly rolled S-NFT collectible claymation fighter for "Hippy Fight Club" (inspired by late-90s MTV Celebrity Deathmatch + Bored Ape Yacht Club trait-rarity collectibles).
Archetype direction: ${biasText}. ${extraPrompt}
Make the sculpting details tactile (thumbprints, fork-scored clay, real toothpicks, exposed copper armature wire, translucent plasticine props). Make the signature finishing move outrageous slapstick claymation comedy (turning the opponent into tie-dye clay soup, ceramic pottery, plasticine pancakes, etc.).`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            inspiration: { type: Type.STRING },
            biography: { type: Type.STRING },
            aesthetic: { type: Type.STRING },
            visualDetails: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 formatted strings like "Hair: ...", "Attire: ...", "Accessories: ..."',
            },
            finishingMove: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                description: { type: Type.STRING },
              },
              required: ['name', 'description'],
            },
            musicStyle: {
              type: Type.STRING,
              description: 'Short genre prompt for their 30s arena entrance theme.',
            },
            stats: {
              type: Type.OBJECT,
              properties: {
                power: { type: Type.INTEGER },
                grooviness: { type: Type.INTEGER },
                durability: { type: Type.INTEGER },
                chaos: { type: Type.INTEGER },
              },
              required: ['power', 'grooviness', 'durability', 'chaos'],
            },
            rarityTier: {
              type: Type.STRING,
              description: 'One of: Common, Uncommon, Rare, Epic, Mythic',
            },
            serialNumber: {
              type: Type.INTEGER,
              description: '4-digit S-NFT mint number between 1000 and 9999',
            },
            nftTraits: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  value: { type: Type.STRING },
                  rarityPercent: { type: Type.NUMBER },
                },
                required: ['category', 'value', 'rarityPercent'],
              },
              description: 'Exactly 5 collectible traits: Clay Base, Headgear/Hair, Wardrobe, Armature Prop, Aura/Backdrop',
            },
          },
          required: [
            'name',
            'subtitle',
            'inspiration',
            'biography',
            'aesthetic',
            'visualDetails',
            'finishingMove',
            'musicStyle',
            'stats',
            'rarityTier',
            'serialNumber',
            'nftTraits',
          ],
        },
      },
    });

    const data = JSON.parse((response.text ?? '{}').trim());
    const id = `nft-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const clampStat = (val: unknown) => {
      const n = Number(val);
      if (Number.isNaN(n)) return 75;
      return Math.max(45, Math.min(99, Math.round(n)));
    };

    res.json({
      fighter: {
        id,
        name: data.name,
        subtitle: data.subtitle,
        division: 'minted',
        inspiration: data.inspiration || 'Hippy Fight Club S-NFT Genesis Drop',
        biography: data.biography,
        aesthetic: data.aesthetic,
        visualDetails: Array.isArray(data.visualDetails) ? data.visualDetails.slice(0, 4) : [],
        finishingMove: data.finishingMove,
        musicStyle: data.musicStyle,
        stats: {
          power: clampStat(data.stats?.power),
          grooviness: clampStat(data.stats?.grooviness),
          durability: clampStat(data.stats?.durability),
          chaos: clampStat(data.stats?.chaos),
        },
        rarityTier: data.rarityTier || 'Rare',
        serialNumber: Number(data.serialNumber) || Math.floor(1000 + Math.random() * 8999),
        nftTraits: Array.isArray(data.nftTraits) ? data.nftTraits.slice(0, 5) : [],
      },
    });
  } catch (err) {
    console.error('[mint-fighter]', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// Mount Vite dev middleware in development or static dist in production
async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hippy Fight Club Broadcast Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
