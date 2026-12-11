export type FighterDivision = 'greenbacks' | 'legends' | 'rivals' | 'minted';

export type WorkspaceTab = 'fight' | 'roster' | 'arena' | 'forge' | 'vault';

export interface NFTTrait {
  category: string;
  value: string;
  rarityPercent: number;
}

export interface FighterStats {
  power: number;
  grooviness: number;
  durability: number;
  chaos: number;
}

export interface Character {
  id: string;
  name: string;
  subtitle: string;
  division: FighterDivision;
  inspiration: string;
  biography: string;
  aesthetic: string;
  visualDetails: string[];
  finishingMove: {
    name: string;
    description: string;
  };
  musicStyle: string;
  stats: FighterStats;
  defaultPortrait?: string;
  rarityTier?: 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Mythic';
  serialNumber?: number;
  nftTraits?: NFTTrait[];
}

export interface CommentaryLine {
  speaker: 'Johnny' | 'Nick';
  style: string;
  line: string;
}

export interface VaultItem {
  id: string;
  type: 'video' | 'image' | 'commentary' | 'music';
  title: string;
  subtitle: string;
  url: string;
  fighterId: string;
  opponentId?: string;
  interactionId?: string;
  duration?: string;
  lyrics?: string;
  script?: CommentaryLine[];
  createdAt: number;
}

export interface FighterMediaState {
  modelSheetUrl?: string;
  entranceMusicUrl?: string;
  entranceLyrics?: string;
  finisherVideoUrl?: string;
  finisherInteractionId?: string;
  commentaryAudioUrl?: string;
  commentaryScript?: CommentaryLine[];
}

export const DIVISION_LABELS: Record<FighterDivision, string> = {
  greenbacks: 'Greenbacks Originals',
  legends: 'Hippy Legends',
  rivals: 'Infamous Rivals',
  minted: 'Minted S-NFTs',
};
