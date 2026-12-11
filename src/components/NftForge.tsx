import { useState } from 'react';
import {
  Check,
  Dices,
  Download,
  Image as ImageIcon,
  Loader2,
  Plus,
  Swords,
} from 'lucide-react';
import { generateModelSheet, getDownloadUrl, mintRandomFighter } from '../lib/studioApi';
import type { Character, VaultItem } from '../types/studio';

interface NftForgeProps {
  onInductFighter: (fighter: Character, portraitUrl?: string) => void;
  onAddVaultItem: (item: VaultItem) => void;
  onOpenInStudio: (fighterId: string) => void;
  onFightInArena: (fighterId: string) => void;
}

const BIAS_OPTIONS = [
  { key: 'any', label: 'Any Archetype' },
  { key: 'greenbacks', label: 'Greenbacks Cosmic' },
  { key: 'legends', label: '60s Rock Legend' },
  { key: 'rivals', label: 'Media Mogul Heel' },
];

export default function NftForge({
  onInductFighter,
  onAddVaultItem,
  onOpenInStudio,
  onFightInArena,
}: NftForgeProps) {
  const [divisionBias, setDivisionBias] = useState('any');
  const [customTheme, setCustomTheme] = useState('');
  const [draftFighter, setDraftFighter] = useState<Character | null>(null);
  const [portraitUrl, setPortraitUrl] = useState<string | null>(null);
  const [inducted, setInducted] = useState(false);

  const [busyTask, setBusyTask] = useState<null | 'roll' | 'sculpt'>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleRollFighter = async () => {
    setBusyTask('roll');
    setErrorMessage(null);
    setPortraitUrl(null);
    setInducted(false);
    try {
      const { fighter } = await mintRandomFighter({ divisionBias, customTheme });
      setDraftFighter(fighter);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to roll random NFT fighter.');
    } finally {
      setBusyTask(null);
    }
  };

  const handleSculptPortrait = async () => {
    if (!draftFighter) return;
    setBusyTask('sculpt');
    setErrorMessage(null);
    try {
      const res = await generateModelSheet(draftFighter, '1K', 'portrait');
      setPortraitUrl(res.imageUrl);
      onAddVaultItem({
        id: res.mediaId,
        type: 'image',
        title: `${draftFighter.name} #${draftFighter.serialNumber || 'NFT'}`,
        subtitle: `${draftFighter.rarityTier || 'Rare'} S-NFT Claymation Portrait`,
        url: res.imageUrl,
        fighterId: draftFighter.id,
        createdAt: Date.now(),
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to sculpt clay portrait.');
    } finally {
      setBusyTask(null);
    }
  };

  const handleInduct = () => {
    if (!draftFighter || inducted) return;
    onInductFighter(draftFighter, portraitUrl || undefined);
    setInducted(true);
  };

  return (
    <div className="max-w-[1440px] mx-auto w-full px-6 sm:px-8 py-6 space-y-6">
      <div className="border-b border-[#2C303A] pb-5">
        <p className="text-xs font-medium text-neutral-400">
          Procedural Trait Generator · Playable S-NFT Claymation Collectibles
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-wide text-white mt-1 [text-wrap:balance]">
          NFT Fighter Forge
        </h1>
      </div>

      {/* Controls Bar */}
      <div className="bg-[#181A1F] border border-[#2C303A] rounded-lg p-5 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-5 space-y-2">
            <label className="text-xs font-semibold text-neutral-300 block">Archetype Bias</label>
            <div className="flex flex-wrap gap-1 p-1 bg-[#101114] border border-[#2C303A] rounded-md">
              {BIAS_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => setDivisionBias(opt.key)}
                  className={`flex-1 min-w-[100px] px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    divisionBias === opt.key
                      ? 'bg-[#21242B] text-white'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-2">
            <label htmlFor="custom-theme-input" className="text-xs font-semibold text-neutral-300 block">
              Optional Theme Twist
            </label>
            <input
              id="custom-theme-input"
              type="text"
              value={customTheme}
              onChange={(e) => setCustomTheme(e.target.value)}
              placeholder="e.g., Roller-skating mushroom DJ or corrupt weather anchor"
              className="w-full bg-[#101114] border border-[#2C303A] rounded-md px-3 py-2 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-amber-500/70"
            />
          </div>

          <div className="lg:col-span-3">
            <button
              onClick={handleRollFighter}
              disabled={busyTask !== null}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-[#101114] text-sm font-semibold rounded-md transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {busyTask === 'roll' ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Dices size={16} />
              )}
              {busyTask === 'roll' ? 'Rolling Traits...' : 'Roll Random Fighter'}
            </button>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="px-4 py-3 bg-red-950/50 border border-red-700/60 rounded-md flex items-center justify-between gap-4 text-sm text-red-200">
          <span>{errorMessage}</span>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-xs font-medium text-red-300 hover:text-white whitespace-nowrap shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Minted Fighter Workspace */}
      {!draftFighter ? (
        <div className="bg-[#181A1F] border border-[#2C303A] rounded-lg p-12 text-center space-y-3">
          <Dices size={36} className="text-neutral-600 mx-auto" />
          <h2 className="font-display text-3xl font-bold text-white tracking-wide">
            No Fighter Rolled Yet
          </h2>
          <p className="text-sm text-neutral-400 max-w-md mx-auto">
            Roll a procedurally generated Hippy Fight Club S-NFT fighter with randomized clay traits, rarity odds, combat stats, and a bespoke claymation finishing move—then sculpt their portrait and induct them straight into the playable roster.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left 5 cols: Collectible Clay Portrait Card */}
          <div className="xl:col-span-5 bg-[#181A1F] border border-[#2C303A] rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-neutral-400">HFC GENESIS S-NFT</span>
              <span className="text-amber-400 font-semibold">
                {draftFighter.rarityTier || 'Rare'} · #{draftFighter.serialNumber}
              </span>
            </div>

            <div className="relative aspect-square w-full bg-[#101114] border border-[#2C303A] rounded-md overflow-hidden flex items-center justify-center">
              {portraitUrl ? (
                <img
                  src={portraitUrl}
                  alt={`${draftFighter.name} claymation collectible card`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center p-6 space-y-2 max-w-xs">
                  <ImageIcon size={32} className="text-neutral-600 mx-auto" />
                  <p className="text-sm font-medium text-neutral-300">Blueprint Ready to Sculpt</p>
                  <p className="text-xs text-neutral-500">
                    Click Sculpt Clay Portrait to render this fighter in 3D stop-motion plasticine.
                  </p>
                </div>
              )}

              {busyTask === 'sculpt' && (
                <div className="absolute inset-0 bg-[#101114]/85 backdrop-blur-xs flex flex-col items-center justify-center text-white p-6 text-center">
                  <Loader2 size={28} className="animate-spin text-amber-400 mb-3" />
                  <p className="text-sm font-semibold">Sculpting 1:1 Claymation S-NFT Card...</p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={handleSculptPortrait}
                disabled={busyTask !== null}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ImageIcon size={15} />
                {portraitUrl ? 'Re-Sculpt Portrait' : 'Sculpt Clay Portrait'}
              </button>

              {portraitUrl && (
                <a
                  href={getDownloadUrl(portraitUrl)}
                  download
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-[#21242B] hover:bg-[#2B2F39] text-neutral-200 text-sm font-medium rounded-md border border-[#2C303A] whitespace-nowrap shrink-0"
                >
                  <Download size={15} />
                  PNG
                </a>
              )}
            </div>

            <div className="pt-3 border-t border-[#2C303A] flex flex-wrap items-center gap-2.5">
              <button
                onClick={handleInduct}
                disabled={inducted}
                className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  inducted
                    ? 'bg-green-950/60 border border-green-700/60 text-green-300 cursor-default'
                    : 'bg-green-600 hover:bg-green-500 text-[#101114]'
                }`}
              >
                {inducted ? <Check size={16} /> : <Plus size={16} />}
                {inducted ? 'Added to Playable Roster' : 'Add to Playable Roster'}
              </button>

              {inducted && (
                <>
                  <button
                    onClick={() => onOpenInStudio(draftFighter.id)}
                    className="px-3.5 py-2.5 bg-[#21242B] hover:bg-[#2B2F39] text-white text-xs font-semibold rounded-md border border-[#2C303A] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open in Studio
                  </button>
                  <button
                    onClick={() => onFightInArena(draftFighter.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#21242B] hover:bg-[#2B2F39] text-amber-400 text-xs font-semibold rounded-md border border-[#2C303A] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Swords size={13} />
                    Fight Now
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Right 7 cols: Lore, Traits & Finisher Specs */}
          <div className="xl:col-span-7 space-y-6">
            <div className="bg-[#181A1F] border border-[#2C303A] rounded-lg p-6 space-y-5">
              <div>
                <p className="text-xs text-neutral-400">{draftFighter.inspiration}</p>
                <h2 className="font-display text-4xl font-extrabold text-white tracking-wide mt-0.5">
                  {draftFighter.name}
                </h2>
                <p className="text-amber-400 font-medium text-sm">{draftFighter.subtitle}</p>
              </div>

              <p className="text-sm text-neutral-300 leading-relaxed">{draftFighter.biography}</p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#2C303A]">
                {(
                  [
                    ['Power', draftFighter.stats.power],
                    ['Grooviness', draftFighter.stats.grooviness],
                    ['Durability', draftFighter.stats.durability],
                    ['Chaos', draftFighter.stats.chaos],
                  ] as const
                ).map(([label, val]) => (
                  <div key={label} className="bg-[#101114] border border-[#2C303A] rounded-md p-3">
                    <div className="text-xs text-neutral-400">{label}</div>
                    <div className="font-mono tabular-nums text-xl font-semibold text-white mt-0.5">
                      {val}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Rarity Trait Ledger */}
            {draftFighter.nftTraits && draftFighter.nftTraits.length > 0 && (
              <div className="bg-[#181A1F] border border-[#2C303A] rounded-lg p-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-white">Procedural Trait Manifest</h3>
                  <span className="text-xs font-mono text-neutral-400">DROP ODDS</span>
                </div>
                <div className="divide-y divide-[#2C303A]">
                  {draftFighter.nftTraits.map((trait, idx) => (
                    <div key={idx} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                      <div>
                        <span className="text-xs text-neutral-500 block">{trait.category}</span>
                        <span className="text-neutral-200 font-medium">{trait.value}</span>
                      </div>
                      <span className="font-mono tabular-nums text-xs text-amber-400">
                        {trait.rarityPercent.toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Sculpting Specs & Finishing Move */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-[#181A1F] border border-[#2C303A] rounded-lg p-5 space-y-2.5">
                <h3 className="text-sm font-semibold text-white">Sculpting Notes</h3>
                <p className="text-xs text-neutral-400 leading-relaxed">{draftFighter.aesthetic}</p>
                <ul className="space-y-1.5 text-xs text-neutral-300 leading-relaxed pt-2 border-t border-[#2C303A]">
                  {draftFighter.visualDetails.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-[#181A1F] border border-red-900/60 rounded-lg p-5 space-y-2">
                <span className="text-xs font-medium text-red-400">Signature Finishing Move</span>
                <h3 className="font-display text-3xl font-bold text-white tracking-wide">
                  {draftFighter.finishingMove.name}
                </h3>
                <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                  {draftFighter.finishingMove.description}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
