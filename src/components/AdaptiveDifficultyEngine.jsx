import { useEffect } from "react";
import { base44 } from "@/api/base44Client";

export default function AdaptiveDifficultyEngine({ user, exerciseType, currentScore, onLevelAdjust }) {
  useEffect(() => {
    if (!user || !currentScore) return;

    const adjustDifficulty = async () => {
      try {
        const skills = await base44.entities.UserSkills.filter({
          user_email: user.email,
          exercise_type: exerciseType
        });

        let userSkill;
        if (skills.length === 0) {
          userSkill = await base44.entities.UserSkills.create({
            user_email: user.email,
            exercise_type: exerciseType,
            current_level: "beginner",
            total_exercises_completed: 1,
            consecutive_high_scores: currentScore >= 80 ? 1 : 0
          });
        } else {
          userSkill = skills[0];
          const newConsecutiveHighScores = currentScore >= 80 
            ? (userSkill.consecutive_high_scores || 0) + 1 
            : 0;

          let newLevel = userSkill.current_level;
          
          // Level up logic
          if (newConsecutiveHighScores >= 3 && newLevel === "beginner") {
            newLevel = "intermediate";
            onLevelAdjust?.("intermediate", "Promoted to Intermediate!");
          } else if (newConsecutiveHighScores >= 4 && newLevel === "intermediate") {
            newLevel = "advanced";
            onLevelAdjust?.("advanced", "Promoted to Advanced!");
          } else if (newConsecutiveHighScores >= 5 && newLevel === "advanced") {
            newLevel = "expert";
            onLevelAdjust?.("expert", "Promoted to Expert Level!");
          }

          // Level down logic if struggling
          if (currentScore < 50 && userSkill.total_exercises_completed >= 5) {
            if (newLevel === "expert") newLevel = "advanced";
            else if (newLevel === "advanced") newLevel = "intermediate";
            else if (newLevel === "intermediate") newLevel = "beginner";
          }

          await base44.entities.UserSkills.update(userSkill.id, {
            total_exercises_completed: (userSkill.total_exercises_completed || 0) + 1,
            consecutive_high_scores: newConsecutiveHighScores,
            current_level: newLevel
          });
        }
      } catch (error) {
        console.error("Error adjusting difficulty:", error);
      }
    };

    adjustDifficulty();
  }, [user, exerciseType, currentScore]);

  return null;
}