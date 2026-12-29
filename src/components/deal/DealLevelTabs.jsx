import React from "react";
import { Lock } from "lucide-react";
import { LEVELS, LEVEL_DISPLAY, LEVEL_GRADIENT } from "@/lib/levels";

export default function DealLevelTabs({ selected, onSelect, isUnlocked }) {
  return (
    <div className="flex flex-wrap gap-2">
      {LEVELS.map((level) => {
        const unlocked = isUnlocked(level);
        const style = selected === level
          ? `bg-gradient-to-r ${LEVEL_GRADIENT[level]} text-white border-transparent shadow-md`
          : unlocked
          ? "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
          : "bg-slate-50 text-slate-400 border-slate-100 cursor-not-allowed";
        return (
          <button
            key={level}
            type="button"
            disabled={!unlocked}
            aria-pressed={selected === level}
            onClick={() => onSelect(level)}
            className={`flex items-center gap-1.5 rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors ${style}`}
          >
            {!unlocked && <Lock className="h-3 w-3" />}
            {LEVEL_DISPLAY[level]}
          </button>
        );
      })}
    </div>
  );
}