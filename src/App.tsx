import { useEffect, useState } from 'react';
import ClipVault from './components/ClipVault';
import MatchupArena from './components/MatchupArena';
import NftForge from './components/NftForge';
import FightMode from './game/FightMode';
import RosterStudio from './components/RosterStudio';
import { initialCharacters } from './data/characters';
import type { Character, FighterMediaState, VaultItem, WorkspaceTab } from './types/studio';

const MINTED_STORAGE_KEY = 'hfc_minted_fighters_v1';

const NAV_TABS: Array<{ key: WorkspaceTab; label: string }> = [
  { key: 'fight', label: 'Fight' },
  { key: 'roster', label: 'Roster Studio' },
  { key: 'arena', label: 'Matchup Arena' },
  { key: 'forge', label: 'NFT Forge' },
  { key: 'vault', label: 'Clip Vault' },
];

function loadMintedFighters(): Character[] {
  try {
    const raw = window.localStorage.getItem(MINTED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [mintedFighters, setMintedFighters] = useState<Character[]>(() => loadMintedFighters());
  const allCharacters = [...initialCharacters, ...mintedFighters];

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('fight');
  const [selectedFighterId, setSelectedFighterId] = useState<string>(initialCharacters[0].id);
  const [arenaRedId, setArenaRedId] = useState<string>('jim-morrison');
  const [arenaBlueId, setArenaBlueId] = useState<string>('tom-hanks-dad');

  const [mediaByFighter, setMediaByFighter] = useState<Record<string, FighterMediaState>>({});
  const [vaultItems, setVaultItems] = useState<VaultItem[]>([]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MINTED_STORAGE_KEY, JSON.stringify(mintedFighters));
    } catch {
      // Ignore storage quota issues
    }
  }, [mintedFighters]);

  const handleUpdateFighterMedia = (fighterId: string, patch: Partial<FighterMediaState>) => {
    setMediaByFighter((prev) => ({
      ...prev,
      [fighterId]: {
        ...(prev[fighterId] || {}),
        ...patch,
      },
    }));
  };

  const handleAddVaultItem = (item: VaultItem) => {
    setVaultItems((prev) => [item, ...prev]);
  };

  const handleRemoveVaultItem = (id: string) => {
    setVaultItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleInductFighter = (fighter: Character, portraitUrl?: string) => {
    setMintedFighters((prev) => [fighter, ...prev]);
    if (portraitUrl) {
      handleUpdateFighterMedia(fighter.id, { modelSheetUrl: portraitUrl });
    }
  };

  const handleSendToArena = (fighterId: string) => {
    setArenaRedId(fighterId);
    const rivals = allCharacters.filter((c) => c.id !== fighterId);
    const rivalPool = rivals.filter((c) => c.division === 'rivals');
    const pool = rivalPool.length > 0 ? rivalPool : rivals;
    if (pool.length > 0) {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      setArenaBlueId(pick.id);
    }
    setActiveTab('arena');
  };

  const handleNewRandomMatchup = () => {
    if (allCharacters.length >= 2) {
      const i = Math.floor(Math.random() * allCharacters.length);
      let j = Math.floor(Math.random() * allCharacters.length);
      while (j === i) {
        j = Math.floor(Math.random() * allCharacters.length);
      }
      setArenaRedId(allCharacters[i].id);
      setArenaBlueId(allCharacters[j].id);
    }
    setActiveTab('arena');
  };

  if (activeTab === 'fight') {
    return <FightMode onExit={() => setActiveTab('roster')} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#101114] text-[#F4F5F7]">
      {/* Strict 3-Zone Top Broadcast Bar */}
      <header className="sticky top-0 z-30 h-16 bg-[#14161A]/95 backdrop-blur-sm border-b border-[#2C303A]">
        <div className="max-w-[1440px] mx-auto h-full px-6 sm:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element display wordmark */}
          <button
            onClick={() => setActiveTab('roster')}
            className="font-display text-2xl sm:text-3xl font-extrabold tracking-wider text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Hippy Fight Club
          </button>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {NAV_TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-red-500 text-white'
                      : 'border-transparent text-neutral-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              onClick={handleNewRandomMatchup}
              className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Matchup
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Bar (visible below md only) */}
      <nav className="flex md:hidden items-center justify-around border-b border-[#2C303A] bg-[#14161A] px-2 py-1.5 overflow-x-auto">
        {NAV_TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 ${
                active ? 'bg-[#21242B] text-white' : 'text-neutral-400'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Active Studio Workspace */}
      <main className="flex-1 flex flex-col">
        {activeTab === 'roster' && (
          <RosterStudio
            characters={allCharacters}
            selectedId={selectedFighterId}
            onSelectFighter={setSelectedFighterId}
            mediaByFighter={mediaByFighter}
            onUpdateFighterMedia={handleUpdateFighterMedia}
            onAddVaultItem={handleAddVaultItem}
            onSendToArena={handleSendToArena}
          />
        )}

        {activeTab === 'arena' && (
          <MatchupArena
            characters={allCharacters}
            initialRedId={arenaRedId}
            initialBlueId={arenaBlueId}
            mediaByFighter={mediaByFighter}
            onAddVaultItem={handleAddVaultItem}
          />
        )}

        {activeTab === 'forge' && (
          <NftForge
            onInductFighter={handleInductFighter}
            onAddVaultItem={handleAddVaultItem}
            onOpenInStudio={(id) => {
              setSelectedFighterId(id);
              setActiveTab('roster');
            }}
            onFightInArena={handleSendToArena}
          />
        )}

        {activeTab === 'vault' && (
          <ClipVault
            items={vaultItems}
            onAddVaultItem={handleAddVaultItem}
            onRemoveVaultItem={handleRemoveVaultItem}
            onNavigateStudio={() => setActiveTab('roster')}
            onNavigateArena={() => setActiveTab('arena')}
          />
        )}
      </main>
    </div>
  );
}
