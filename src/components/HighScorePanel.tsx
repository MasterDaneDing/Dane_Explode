import React from 'react';
import { Receipt, Trophy } from 'lucide-react';

export interface HighScoreEntry {
  id: string;
  playerName: string;
  scoreHkd: number;
  dishesEaten: number;
  dateIso: string;
}

export interface BillLineItem {
  id: string;
  name: string;
  hkd: number;
  isWeight?: boolean;
}

interface HighScorePanelProps {
  moneyHkd: number;
  lastDeltaHkd: number | null;
  bloat: number;
  dishesEaten: number;
  highScores: HighScoreEntry[];
  billItems: BillLineItem[];
}

function getTummyMood(bloat: number): string {
  if (bloat >= 100) return 'POPPED!';
  if (bloat >= 86) return 'SUPER FULL!';
  if (bloat >= 62) return 'Getting Tight';
  if (bloat >= 32) return 'Happy Tummy';
  return 'Hungry!';
}

export const HighScorePanel: React.FC<HighScorePanelProps> = ({
  moneyHkd,
  lastDeltaHkd,
  bloat,
  dishesEaten,
  highScores,
  billItems,
}) => {
  const bestScore = highScores[0]?.scoreHkd ?? 0;
  const clampedBloat = Math.min(100, Math.max(0, Math.round(bloat)));
  const tummyMood = getTummyMood(clampedBloat);

  const meterColor =
    clampedBloat >= 85
      ? 'bg-rose-500'
      : clampedBloat >= 60
      ? 'bg-amber-400'
      : 'bg-emerald-400';

  return (
    <aside className="flex flex-col gap-4">
      {/* Sunny Money Counter Card */}
      <div className="bg-[#FEF08A] border-2 border-[#2B2138] rounded-3xl p-5 shadow-[4px_4px_0px_#2B2138]">
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-extrabold text-[#2B2138]">Money Counter</span>
          <span className="text-xs font-mono tabular-nums font-bold text-[#6B4F1D]">
            Best: HK${bestScore.toLocaleString()}
          </span>
        </div>

        <div className="mt-1.5 flex items-baseline justify-between gap-2">
          <div
            className="text-4xl font-bold tracking-tight text-[#2B2138] font-mono tabular-nums"
            data-testid="money-counter"
          >
            HK${moneyHkd.toLocaleString()}
          </div>
          {lastDeltaHkd !== null && lastDeltaHkd > 0 && (
            <span className="text-sm font-extrabold font-mono tabular-nums text-emerald-700">
              +HK${lastDeltaHkd.toLocaleString()}
            </span>
          )}
        </div>

        {/* Visual Tummy Meter (without spoiling food bloat math!) */}
        <div className="mt-3.5 pt-3 border-t border-[#2B2138]/15">
          <div className="flex items-center justify-between text-xs font-bold text-[#2B2138]">
            <span>Tummy Meter</span>
            <span className={clampedBloat >= 85 ? 'text-rose-700 font-extrabold' : ''}>
              {tummyMood}
            </span>
          </div>
          <div className="mt-1.5 h-3.5 w-full bg-white rounded-full border-2 border-[#2B2138] overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${meterColor}`}
              style={{ width: `${clampedBloat}%` }}
            />
          </div>
        </div>
      </div>

      {/* The Diner Bill (shows charges of each item eaten) */}
      <div className="bg-white border-2 border-[#2B2138] rounded-3xl p-5 shadow-[4px_4px_0px_#2B2138] flex flex-col">
        <div className="flex items-center justify-between pb-2.5 border-b-2 border-dashed border-slate-200">
          <h3
            className="text-base font-bold text-[#2B2138] flex items-center gap-2"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <Receipt className="w-4 h-4 text-rose-500" />
            <span>The Bill</span>
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {dishesEaten} {dishesEaten === 1 ? 'item' : 'items'}
          </span>
        </div>

        {billItems.length === 0 ? (
          <p className="py-5 text-center text-xs text-slate-500">
            Mr. Dane&apos;s receipt is empty. Swipe a dish to start the bill!
          </p>
        ) : (
          <div className="max-h-48 overflow-y-auto py-2 pr-1 space-y-1.5">
            {billItems.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 text-xs py-1 border-b border-slate-100 last:border-b-0"
              >
                <span className="truncate font-semibold text-[#2B2138]">
                  <span className="font-mono text-slate-400 mr-1.5">
                    {String(billItems.length - idx).padStart(2, '0')}
                  </span>
                  {item.name}
                </span>
                <span
                  className={`font-mono tabular-nums font-bold shrink-0 ${
                    item.isWeight ? 'text-sky-600' : 'text-emerald-700'
                  }`}
                >
                  {item.isWeight ? 'Slim! HK$0' : `HK$${item.hkd.toLocaleString()}`}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="pt-2.5 mt-1 border-t-2 border-dashed border-slate-200 flex items-center justify-between font-mono tabular-nums text-sm font-extrabold text-[#2B2138]">
          <span>TOTAL</span>
          <span>HK${moneyHkd.toLocaleString()}</span>
        </div>
      </div>

      {/* Saved High Scores */}
      <div className="bg-[#E0F2FE] border-2 border-[#2B2138] rounded-3xl p-4 shadow-[4px_4px_0px_#2B2138]">
        <div className="flex items-center justify-between mb-2.5">
          <h3
            className="text-sm font-bold text-[#2B2138] flex items-center gap-1.5"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>High Scores</span>
          </h3>
          <span className="text-[11px] font-semibold text-slate-600">Saved locally</span>
        </div>

        {highScores.length === 0 ? (
          <p className="text-xs text-slate-600">
            Play a round and save your score to claim #1!
          </p>
        ) : (
          <ol className="space-y-1.5">
            {highScores.slice(0, 5).map((entry, idx) => (
              <li
                key={entry.id}
                className="flex items-center justify-between text-xs bg-white/80 rounded-xl px-3 py-1.5 border border-[#2B2138]/15"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono tabular-nums font-bold text-rose-500 w-4">
                    {idx + 1}.
                  </span>
                  <span className="font-bold text-[#2B2138] truncate">
                    {entry.playerName}
                  </span>
                </div>
                <span className="font-mono tabular-nums font-extrabold text-emerald-700 shrink-0 pl-2">
                  HK${entry.scoreHkd.toLocaleString()}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </aside>
  );
};
