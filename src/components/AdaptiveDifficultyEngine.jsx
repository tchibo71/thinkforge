import { useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { LEVELS, LEVEL_UP_THRESHOLD, normalizeLevel } from "@/lib/levels";

const LEVEL_DOWN_MAP = {
  grand_master: 'master',
  master: 'advanced',
  advanced: 'intermediate_advanced',
  intermediate_advanced: 'intermediate_low',
  intermediate_low: 'beginner',
  beginner: 'novice',
  novice: 'novice',
};

export default function AdaptiveDifficultyEngine({ user, exerciseType, currentScore, onLevelAdjust }) {
  useEffect(() => {
    if (!user || currentScore === null || currentScore === undefined) return;

    const adjustDifficulty = async () => {
      try {
        const skills = await base44.entities.UserSkills.filter({
          user_email: user.email,
          exercise_type: exerciseType
        });

        if (skills.length === 0) {
          await base44.entities.UserSkills.create({
            user_email: user.email,
            exercise_type: exerciseType,
            current_level: "novice",
            total_exercises_completed: 1,
            consecutive_high_scores: currentScore >= 80 ? 1 : 0
          });
          return;
        }

        const userSkill = skills[0];
        // Normalize old level names
        const currentLevel = normalizeLevel(userSkill.current_level || 'novice');
        const currentLevelIndex = LEVELS.indexOf(currentLevel);

        const newConsecutive = currentScore >= 80
          ? (userSkill.consecutive_high_scores || 0) + 1
          : 0;

        let newLevel = currentLevel;
        let message = null;

        // Level UP: 5 consecutive 80%+ in any level above novice
        if (newConsecutive >= LEVEL_UP_THRESHOLD && currentLevelIndex < LEVELS.length - 1) {
          newLevel = LEVELS[currentLevelIndex + 1];
          message = `🎉 Promoted to ${newLevel.replace('_', ' ')}!`;
        }

        // Level DOWN: struggling (score < 50 after at least 5 total)
        if (currentScore < 50 && (userSkill.total_exercises_completed || 0) >= 5) {
          newLevel = LEVEL_DOWN_MAP[currentLevel] || currentLevel;
        }

        await base44.entities.UserSkills.update(userSkill.id, {
          total_exercises_completed: (userSkill.total_exercises_completed || 0) + 1,
          consecutive_high_scores: newLevel !== currentLevel ? 0 : newConsecutive,
          current_level: newLevel
        });

        if (message) onLevelAdjust?.(newLevel, message);
      } catch (error) {
        console.error("[AdaptiveDifficulty] Error:", error);
      }
    };

    adjustDifficulty();
  }, [user, exerciseType, currentScore]);

  return null;
}