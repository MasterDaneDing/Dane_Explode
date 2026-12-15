import React, { useCallback, useEffect, useRef, useState } from 'react';
import { apiUrl } from './lib/api';
import { Camera, Dumbbell, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { FoodItem, GYM_WEIGHTS_ITEM, INITIAL_PANTRY } from './data/pantry';
import { MrDaneSvg } from './components/MrDaneSvg';
import { FoodVisual } from './components/FoodVisual';
import { BillLineItem, HighScoreEntry, HighScorePanel } from './components/HighScorePanel';
import { VisionPantryModal } from './components/VisionPantryModal';
import { soundEngine } from './utils/sound';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'EXPLODING' | 'GAME_OVER';

const HIGH_SCORES_KEY = 'mr_dane_2_high_scores_v1';
const BASE_ROUND_SECONDS = 5.0;
const MIN_ROUND_SECONDS = 2.6;
const WEIGHT_SPAWN_CHANCE = 0.1; // 10% chance per round

function loadSavedScores(): HighScoreEntry[] {
  try {
    const raw = localStorage.getItem(HIGH_SCORES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveScores(entries: HighScoreEntry[]) {
  try {
    localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(entries.slice(0, 10)));
  } catch {
    // Ignore storage quota errors
  }
}

const PANTRY_KEY = 'mr_dane_2_pantry_v1';
const MAX_SAVED_PANTRY = 40;

// Keep only the newest web/uploaded dishes so the default pantry can't grow forever.
function loadSavedPantry(): FoodItem[] | null {
  try {
    const raw = localStorage.getItem(PANTRY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    const valid = parsed.filter((d) => d && typeof d.id === 'string' && typeof d.name === 'string');
    return valid.length ? (valid as FoodItem[]) : null;
  } catch {
    return null;
  }
}

function savePantry(pantry: FoodItem[]) {
  try {
    const keep = pantry.filter((d) => d.sourceType !== 'curated' && d.sourceType !== 'special').slice(0, MAX_SAVED_PANTRY);
    localStorage.setItem(PANTRY_KEY, JSON.stringify(keep));
  } catch {
    // Ignore storage quota errors (base64 images can be large)
  }
}

function pickThreeChoices(
  pool: FoodItem[],
  excludeIds: string[] = [],
  allowWeights = false,
): FoodItem[] {
  const candidates = pool.filter((item) => !excludeIds.includes(item.id));
  const source = candidates.length >= 3 ? candidates : pool;
  const shuffled = [...source].sort(() => Math.random() - 0.5);

  const picked: FoodItem[] = [];
  for (const item of shuffled) {
    if (picked.length >= 3) break;
    if (!picked.some((p) => p.id === item.id)) {
      picked.push(item);
    }
  }
  while (picked.length < 3 && pool.length > 0) {
    picked.push(pool[picked.length % pool.length]);
  }

  // 10% chance to replace one random slot with Workout Weights!
  if (allowWeights && Math.random() < WEIGHT_SPAWN_CHANCE && picked.length === 3) {
    const slotIdx = Math.floor(Math.random() * 3);
    picked[slotIdx] = GYM_WEIGHTS_ITEM;
  }

  return picked;
}

const SPEECH_REACTIONS = [
  'Yum yum!',
  'He-he, more!',
  'Ooh, tasty!',
  'Hey-hey, keep going!',
  'My tummy is growing!',
];

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [pantry, setPantry] = useState<FoodItem[]>(() => loadSavedPantry() ?? INITIAL_PANTRY);
  const [choices, setChoices] = useState<FoodItem[]>(() => pickThreeChoices(loadSavedPantry() ?? INITIAL_PANTRY));
  const [moneyHkd, setMoneyHkd] = useState(0);
  const [lastDeltaHkd, setLastDeltaHkd] = useState<number | null>(null);
  const [bloat, setBloat] = useState(0);
  const [dishesEaten, setDishesEaten] = useState(0);
  const [roundDuration, setRoundDuration] = useState(BASE_ROUND_SECONDS);
  const [timeLeft, setTimeLeft] = useState(BASE_ROUND_SECONDS);
  const [isChewing, setIsChewing] = useState(false);
  const [isSlimming, setIsSlimming] = useState(false);
  const [lastSpeech, setLastSpeech] = useState<string | null>(null);
  const [billItems, setBillItems] = useState<BillLineItem[]>([]);
  const [highScores, setHighScores] = useState<HighScoreEntry[]>(() => loadSavedScores());
  const [playerName, setPlayerName] = useState('Lucas');
  const [scoreSavedForRun, setScoreSavedForRun] = useState(false);
  const [muted, setMuted] = useState(false);
  const [isPantryOpen, setIsPantryOpen] = useState(false);
  const [backendAvailable, setBackendAvailable] = useState<boolean | null>(null);
  const [floatingPopup, setFloatingPopup] = useState<{
    id: number;
    text: string;
    tone: 'money' | 'weight' | 'warn';
  } | null>(null);

  // Drag-and-swipe state
  const [dragState, setDragState] = useState<{
    food: FoodItem;
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
    overMouth: boolean;
  } | null>(null);

  const mouthDropRef = useRef<HTMLDivElement>(null);
  const lastSecondTickRef = useRef<number>(Math.ceil(BASE_ROUND_SECONDS));
  const feedInFlightRef = useRef(false);
  const explodeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    savePantry(pantry);
  }, [pantry]);

  useEffect(() => {
    fetch(apiUrl('/api/health'))
      .then((res) => setBackendAvailable(res.ok))
      .catch(() => setBackendAvailable(false));
  }, []);

  useEffect(() => {
    return () => {
      if (explodeTimerRef.current) {
        window.clearTimeout(explodeTimerRef.current);
      }
    };
  }, []);

  const toggleMute = () => {
    const next = !muted;
    soundEngine.muted = next;
    setMuted(next);
  };

  const triggerExplosion = useCallback(() => {
    soundEngine.playExplode();
    setBloat(100);
    setDragState(null);
    setGameState('EXPLODING');

    if (explodeTimerRef.current) {
      window.clearTimeout(explodeTimerRef.current);
    }
    explodeTimerRef.current = window.setTimeout(() => {
      setGameState('GAME_OVER');
    }, 2000);
  }, []);

  const feedDish = useCallback(
    (food: FoodItem, fromTimeout = false) => {
      if (gameState !== 'PLAYING' || feedInFlightRef.current) return;
      feedInFlightRef.current = true;

      const earned = food.hkdValue;
      const nextBloat = Math.max(0, bloat + food.fattening);

      if (food.isWeight) {
        soundEngine.playWeightLift();
        setIsSlimming(true);
        setLastSpeech('Whoa, feeling lighter!');
        setFloatingPopup({
          id: Date.now(),
          text: 'Workout! Lost some weight!',
          tone: 'weight',
        });
        setTimeout(() => {
          setIsSlimming(false);
          feedInFlightRef.current = false;
        }, 280);
      } else {
        soundEngine.playChomp(food.fattening >= 20);
        setMoneyHkd((prev) => prev + earned);
        setLastDeltaHkd(earned);
        setDishesEaten((prev) => prev + 1);
        setFloatingPopup({
          id: Date.now(),
          text: fromTimeout
            ? `Time up! Ate ${food.name}`
            : `+HK$${earned.toLocaleString()}!`,
          tone: fromTimeout ? 'warn' : 'money',
        });
        setIsChewing(true);
        setLastSpeech(
          nextBloat >= 82
            ? 'Whoa... getting super full!'
            : SPEECH_REACTIONS[Math.floor(Math.random() * SPEECH_REACTIONS.length)],
        );
        setTimeout(() => {
          setIsChewing(false);
          feedInFlightRef.current = false;
        }, 210);
      }

      // Add item to The Bill on the right side
      setBillItems((prev) => [
        {
          id: `${food.id}-${Date.now()}-${Math.random()}`,
          name: food.name,
          hkd: earned,
          isWeight: food.isWeight,
        },
        ...prev,
      ]);

      if (nextBloat >= 100) {
        triggerExplosion();
        return;
      }

      setBloat(nextBloat);

      const nextDuration = Math.max(
        MIN_ROUND_SECONDS,
        BASE_ROUND_SECONDS - Math.floor((dishesEaten + 1) / 3) * 0.25,
      );
      setRoundDuration(nextDuration);
      setTimeLeft(nextDuration);
      lastSecondTickRef.current = Math.ceil(nextDuration);
      setChoices((prevChoices) =>
        pickThreeChoices(
          pantry,
          prevChoices.map((c) => c.id),
          true,
        ),
      );
    },
    [bloat, dishesEaten, gameState, pantry, triggerExplosion],
  );

  // Countdown timer loop
  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        const next = Math.max(0, prev - 0.05);
        const ceilSec = Math.ceil(next);
        if (ceilSec < lastSecondTickRef.current && ceilSec > 0 && ceilSec <= 3) {
          lastSecondTickRef.current = ceilSec;
          soundEngine.playTick(ceilSec === 1);
        }
        return next;
      });
    }, 50);

    return () => window.clearInterval(interval);
  }, [gameState]);

  // If timer hits 0, Mr. Dane gobbles a food item (never weights!)
  useEffect(() => {
    if (gameState !== 'PLAYING' || timeLeft > 0 || feedInFlightRef.current) return;
    const foodOnly = choices.filter((c) => !c.isWeight);
    const worstChoice = [...(foodOnly.length > 0 ? foodOnly : choices)].sort(
      (a, b) => b.fattening - a.fattening,
    )[0];
    if (worstChoice) {
      feedDish(worstChoice, true);
    }
  }, [choices, feedDish, gameState, timeLeft]);

  // Keyboard shortcuts 1 / 2 / 3
  useEffect(() => {
    if (gameState !== 'PLAYING' || isPantryOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1' && choices[0]) feedDish(choices[0]);
      if (e.key === '2' && choices[1]) feedDish(choices[1]);
      if (e.key === '3' && choices[2]) feedDish(choices[2]);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [choices, feedDish, gameState, isPantryOpen]);

  const startNewGame = () => {
    if (explodeTimerRef.current) {
      window.clearTimeout(explodeTimerRef.current);
    }
    feedInFlightRef.current = false;
    setMoneyHkd(0);
    setLastDeltaHkd(null);
    setBloat(0);
    setDishesEaten(0);
    setBillItems([]);
    setFloatingPopup(null);
    setLastSpeech('Feed me!');
    setScoreSavedForRun(false);
    setRoundDuration(BASE_ROUND_SECONDS);
    setTimeLeft(BASE_ROUND_SECONDS);
    lastSecondTickRef.current = Math.ceil(BASE_ROUND_SECONDS);
    setChoices(pickThreeChoices(pantry, [], true));
    setGameState('PLAYING');
  };

  const handleSaveScore = (e: React.FormEvent) => {
    e.preventDefault();
    if (scoreSavedForRun) return;
    const cleanName = playerName.trim() || 'Player';
    const newEntry: HighScoreEntry = {
      id: `score-${Date.now()}`,
      playerName: cleanName.slice(0, 18),
      scoreHkd: moneyHkd,
      dishesEaten,
      dateIso: new Date().toISOString(),
    };
    const updated = [...highScores, newEntry]
      .sort((a, b) => b.scoreHkd - a.scoreHkd)
      .slice(0, 10);
    setHighScores(updated);
    saveScores(updated);
    setScoreSavedForRun(true);
  };

  const isPointOverMouth = (clientX: number, clientY: number): boolean => {
    const el = mouthDropRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    const pad = 28;
    return (
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
    );
  };

  const handleCardPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    food: FoodItem,
  ) => {
    if (gameState !== 'PLAYING') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({
      food,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      overMouth: isPointOverMouth(e.clientX, e.clientY),
    });
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState) return;
    const overMouth = isPointOverMouth(e.clientX, e.clientY);
    setDragState((prev) =>
      prev
        ? {
            ...prev,
            currentX: e.clientX,
            currentY: e.clientY,
            overMouth,
          }
        : null,
    );
  };

  const handleCardPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState) return;
    const dx = Math.abs(e.clientX - dragState.startX);
    const dy = dragState.startY - e.clientY;
    const swipedIntoMouth = isPointOverMouth(e.clientX, e.clientY) || dy > 85;
    const wasQuickTap = dx < 10 && Math.abs(dy) < 10;

    const chosenFood = dragState.food;
    setDragState(null);

    if (swipedIntoMouth || wasQuickTap) {
      feedDish(chosenFood);
    }
  };

  const handleAddDishes = (newDishes: FoodItem[]) => {
    setPantry((prev) => [...newDishes, ...prev]);
    if (gameState === 'TITLE_MENU') {
      setChoices((prev) => pickThreeChoices([...newDishes, ...prev]));
    }
  };

  const handleRemoveDish = (id: string) => {
    setPantry((prev) => prev.filter((d) => d.id !== id));
  };

  const timerPct = Math.max(0, Math.min(100, (timeLeft / roundDuration) * 100));

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF6E5] text-[#2B2138]">
      {/* Cute Diner Header (3 clean zones) */}
      <header className="bg-[#FF8FAB] border-b-2 border-[#2B2138] px-6 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <span
            className="text-2xl font-bold tracking-tight text-[#2B2138] whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Mr. Dane 2.0
          </span>

          {/* Zone 2: Clean single-line links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-[#2B2138]">
            <button
              type="button"
              onClick={() => setIsPantryOpen(true)}
              className="hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Kitchen Menu ({pantry.length})
            </button>
            <button
              type="button"
              onClick={toggleMute}
              className="hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{muted ? 'Unmute' : 'Sound On'}</span>
            </button>
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsPantryOpen(true)}
              className="px-4 py-2 text-xs font-extrabold bg-[#FEF08A] text-[#2B2138] border-2 border-[#2B2138] rounded-xl shadow-[2px_2px_0px_#2B2138] hover:bg-yellow-200 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>AI Food Scanner</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Arena + Right-Side Money Counter & Bill */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">
        {/* Center Game Stage */}
        <section className="bg-white border-2 border-[#2B2138] rounded-3xl p-5 sm:p-6 shadow-[6px_6px_0px_#2B2138] flex flex-col gap-5 relative overflow-hidden">
          {/* Playful Header & Timer */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1
                className="text-2xl sm:text-3xl font-bold text-[#2B2138] text-balance"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {gameState === 'PLAYING'
                  ? 'Swipe yummy food into his mouth!'
                  : gameState === 'EXPLODING'
                  ? 'POOF! Mr. Dane popped!'
                  : gameState === 'GAME_OVER'
                  ? 'Dinner Time Over!'
                  : 'Feed Mr. Dane 2.0!'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Pick foods to run up the HK$ bill—and watch out for super-filling treats unless you spot workout weights!
              </p>
            </div>

            {gameState === 'PLAYING' && (
              <div className="shrink-0 text-right bg-[#FEF08A] border-2 border-[#2B2138] rounded-2xl px-3.5 py-1.5 shadow-[2px_2px_0px_#2B2138]">
                <div
                  className={`text-lg font-extrabold font-mono tabular-nums ${
                    timeLeft <= 1.5 ? 'text-rose-600' : 'text-[#2B2138]'
                  }`}
                >
                  {timeLeft.toFixed(1)}s
                </div>
                <div className="text-[11px] font-bold text-[#5B4636]">Pick 1 of 3</div>
              </div>
            )}
          </div>

          {gameState === 'PLAYING' && (
            <div className="h-3 w-full bg-[#FFF6E5] rounded-full overflow-hidden border-2 border-[#2B2138]">
              <div
                className={`h-full transition-all duration-75 ${
                  timeLeft <= 1.5 ? 'bg-rose-500' : 'bg-sky-400'
                }`}
                style={{ width: `${timerPct}%` }}
              />
            </div>
          )}

          {/* 2.5D Character Drop Stage */}
          <div
            ref={mouthDropRef}
            className={`relative rounded-3xl border-2 border-[#2B2138]/20 min-h-[300px] sm:min-h-[340px] flex items-center justify-center transition-colors ${
              dragState?.overMouth
                ? 'bg-[#FEF08A]/55 border-[#2B2138]'
                : 'bg-gradient-to-b from-[#E0F2FE]/65 to-[#FFF6E5]'
            }`}
          >
            {/* Floating Feedback Popup */}
            {floatingPopup && gameState === 'PLAYING' && (
              <div
                key={floatingPopup.id}
                className={`absolute top-4 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-2xl border-2 border-[#2B2138] shadow-[2px_2px_0px_#2B2138] text-xs font-extrabold font-mono tabular-nums pointer-events-none ${
                  floatingPopup.tone === 'weight'
                    ? 'bg-sky-200 text-sky-950'
                    : floatingPopup.tone === 'warn'
                    ? 'bg-amber-200 text-amber-950'
                    : 'bg-emerald-200 text-emerald-950'
                }`}
              >
                {floatingPopup.text}
              </div>
            )}

            <div className="w-full max-w-[375px] py-2">
              <MrDaneSvg
                bloat={bloat}
                isMouthOpen={Boolean(dragState) || isChewing}
                isChewing={isChewing}
                isSlimming={isSlimming}
                isExploded={gameState === 'EXPLODING' || gameState === 'GAME_OVER'}
                lastSpeech={gameState === 'PLAYING' ? lastSpeech : null}
              />
            </div>

            {/* Skip / Continue prompt during the 2s comical explosion */}
            {gameState === 'EXPLODING' && (
              <div className="absolute bottom-3 right-3 z-20">
                <button
                  type="button"
                  onClick={() => {
                    if (explodeTimerRef.current) window.clearTimeout(explodeTimerRef.current);
                    setGameState('GAME_OVER');
                  }}
                  className="px-3.5 py-1.5 text-xs font-extrabold bg-white border-2 border-[#2B2138] rounded-xl shadow-[2px_2px_0px_#2B2138] hover:bg-yellow-100"
                >
                  See Final Bill
                </button>
              </div>
            )}

            {/* Title Menu Overlay */}
            {gameState === 'TITLE_MENU' && (
              <div className="absolute inset-0 bg-[#FFF6E5]/85 backdrop-blur-[2px] flex items-center justify-center p-4 z-20 rounded-3xl">
                <div className="bg-white border-2 border-[#2B2138] rounded-3xl p-6 max-w-md w-full shadow-[6px_6px_0px_#2B2138] text-center space-y-4">
                  <h2
                    className="text-2xl font-bold text-[#2B2138]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Ready to Feed Mr. Dane?
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Three items flash each round before the clock runs out. Swipe or tap food to grow your <strong className="text-[#2B2138]">HK$ Bill</strong>—guess which foods are super filling, and grab rare <strong className="text-sky-700">Workout Weights</strong> to slim him back down!
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
                    <button
                      type="button"
                      onClick={startNewGame}
                      className="px-6 py-3 text-sm font-extrabold bg-[#34D399] text-[#2B2138] rounded-2xl border-2 border-[#2B2138] shadow-[3px_3px_0px_#2B2138] hover:bg-emerald-400 active:translate-y-0.5 transition-all"
                    >
                      Start Game
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPantryOpen(true)}
                      className="px-5 py-3 text-sm font-bold bg-[#FEF08A] text-[#2B2138] rounded-2xl border-2 border-[#2B2138] shadow-[3px_3px_0px_#2B2138] hover:bg-yellow-200 transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-4 h-4 text-rose-500" />
                      <span>Web Food &amp; Vision</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Compact Game Over Modal positioned cleanly so you can still peek at the POOF explosion */}
            {gameState === 'GAME_OVER' && (
              <div className="absolute inset-0 bg-[#2B2138]/30 flex items-end sm:items-center justify-center p-4 z-20 rounded-3xl">
                <div className="bg-white border-2 border-[#2B2138] rounded-3xl p-5 sm:p-6 max-w-md w-full shadow-[6px_6px_0px_#2B2138] space-y-4 text-center">
                  <div>
                    <div className="text-xs font-extrabold text-rose-600">
                      POOF! Mr. Dane Got Too Full!
                    </div>
                    <h2
                      className="text-2xl font-bold text-[#2B2138] mt-1"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Total Bill: HK${moneyHkd.toLocaleString()}
                    </h2>
                    <p className="text-xs text-slate-600 mt-1">
                      He gobbled up {dishesEaten} dishes before popping!
                    </p>
                  </div>

                  {!scoreSavedForRun ? (
                    <form onSubmit={handleSaveScore} className="flex gap-2">
                      <input
                        type="text"
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        placeholder="Your name..."
                        maxLength={18}
                        className="flex-1 min-w-0 px-3 py-2 text-sm bg-[#FFF9ED] border-2 border-[#2B2138]/25 rounded-xl focus:outline-none focus:border-[#2B2138]"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 text-xs font-extrabold bg-[#FEF08A] text-[#2B2138] border-2 border-[#2B2138] rounded-xl hover:bg-yellow-200 whitespace-nowrap shrink-0"
                      >
                        Save Score
                      </button>
                    </form>
                  ) : (
                    <div className="text-xs font-bold text-emerald-900 bg-emerald-100 border-2 border-[#2B2138] rounded-xl py-2 px-3">
                      High score saved!
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={startNewGame}
                    className="w-full px-6 py-3 text-sm font-extrabold bg-[#34D399] text-[#2B2138] rounded-2xl border-2 border-[#2B2138] shadow-[3px_3px_0px_#2B2138] hover:bg-emerald-400 transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Play Again</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 3 Flashing Choice Cards (NO bloat/rich spoilers — kids infer from the food!) */}
          <div>
            <div className="flex items-center justify-between mb-2.5 text-xs text-slate-600">
              <span className="font-bold">
                Swipe up into mouth, tap a dish, or press 1 / 2 / 3
              </span>
              <button
                type="button"
                onClick={() => setIsPantryOpen(true)}
                className="font-bold text-[#2B2138] underline underline-offset-4 md:hidden"
              >
                Menu ({pantry.length})
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              {choices.map((food, idx) => {
                const isBeingDragged = dragState?.food.id === food.id;

                return (
                  <div
                    key={`${food.id}-${idx}`}
                    onPointerDown={(e) => handleCardPointerDown(e, food)}
                    onPointerMove={handleCardPointerMove}
                    onPointerUp={handleCardPointerUp}
                    onPointerCancel={() => setDragState(null)}
                    role="button"
                    tabIndex={gameState === 'PLAYING' ? 0 : -1}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && gameState === 'PLAYING') {
                        e.preventDefault();
                        feedDish(food);
                      }
                    }}
                    aria-label={
                      food.isWeight
                        ? `Use ${food.name} to help Mr. Dane lose weight`
                        : `Feed ${food.name}, price HK$${food.hkdValue}`
                    }
                    className={`group touch-none select-none cursor-grab active:cursor-grabbing border-2 border-[#2B2138] rounded-2xl overflow-hidden shadow-[4px_4px_0px_#2B2138] hover:-translate-y-0.5 transition-transform flex flex-col ${
                      food.isWeight ? 'bg-[#E0F2FE]' : 'bg-white'
                    } ${
                      gameState === 'PLAYING' && timeLeft <= 1.8 ? 'animate-flash-pulse' : ''
                    } ${isBeingDragged ? 'opacity-35' : ''}`}
                  >
                    <div className="relative h-24 sm:h-32 w-full bg-[#FFF6E5]">
                      <FoodVisual food={food} />
                      <div className="absolute top-2 left-2 bg-white border-2 border-[#2B2138] rounded-lg px-1.5 py-0.5 text-[11px] font-mono font-bold text-[#2B2138]">
                        {idx + 1}
                      </div>
                      <div
                        className={`absolute bottom-2 right-2 border-2 border-[#2B2138] rounded-lg px-2 py-0.5 text-xs font-mono font-extrabold tabular-nums ${
                          food.isWeight
                            ? 'bg-emerald-300 text-[#2B2138]'
                            : 'bg-[#FEF08A] text-[#2B2138]'
                        }`}
                      >
                        {food.isWeight ? 'Slim Down!' : `HK$${food.hkdValue}`}
                      </div>
                    </div>

                    <div className="p-2.5 sm:p-3 flex-1 flex items-center justify-between gap-1.5">
                      <div
                        className="font-bold text-xs sm:text-sm text-[#2B2138] truncate"
                        title={food.name}
                      >
                        {food.name}
                      </div>
                      {food.isWeight && (
                        <Dumbbell className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right-Hand Side: Money Counter, Tummy Meter, The Bill, & High Scores */}
        <HighScorePanel
          moneyHkd={moneyHkd}
          lastDeltaHkd={lastDeltaHkd}
          bloat={bloat}
          dishesEaten={dishesEaten}
          highScores={highScores}
          billItems={billItems}
        />
      </main>

      {/* Floating Dragged Item Ghost */}
      {dragState && (
        <div
          className="fixed z-50 pointer-events-none w-36 rounded-2xl overflow-hidden border-2 border-[#2B2138] bg-white shadow-[6px_6px_0px_#2B2138]"
          style={{
            left: dragState.currentX,
            top: dragState.currentY,
            transform: `translate(-50%, -50%) rotate(${
              dragState.overMouth ? '0deg' : '-4deg'
            }) scale(${dragState.overMouth ? 1.08 : 1})`,
          }}
        >
          <div className="h-24 w-full">
            <FoodVisual food={dragState.food} />
          </div>
          <div className="px-2.5 py-1.5 text-xs font-bold text-[#2B2138] truncate bg-white flex items-center justify-between gap-2">
            <span className="truncate">{dragState.food.name}</span>
            <span className="font-mono text-emerald-700 shrink-0">
              {dragState.food.isWeight ? 'Slim!' : `HK$${dragState.food.hkdValue}`}
            </span>
          </div>
        </div>
      )}

      {/* Kitchen Menu & AI Vision Modal */}
      <VisionPantryModal
        isOpen={isPantryOpen}
        onClose={() => setIsPantryOpen(false)}
        pantry={pantry}
        onAddDishes={handleAddDishes}
        onRemoveDish={handleRemoveDish}
        backendAvailable={backendAvailable}
      />
    </div>
  );
}