import { useMemo } from "react";

const DAILY_LIMIT = 5;

export function useDailyLimit(progress = [], subscriptions = []) {
  const isPremium = useMemo(() => {
    return subscriptions.some(sub => 
      sub.status === 'active' && 
      (sub.subscription_type === 'bundle' || 
       sub.subscription_type === 'scenario_analysis' ||
       sub.subscription_type === 'logic_rules' ||
       sub.subscription_type === 'legal_reasoning')
    );
  }, [subscriptions]);

  const todayExercises = useMemo(() => {
    const today = new Date().toDateString();
    return progress.filter(p => {
      const progressDate = new Date(p.created_date).toDateString();
      return progressDate === today && p.completed;
    }).length;
  }, [progress]);

  const canStartExercise = isPremium || todayExercises < DAILY_LIMIT;
  const remainingToday = Math.max(0, DAILY_LIMIT - todayExercises);

  return {
    isPremium,
    todayExercises,
    dailyLimit: DAILY_LIMIT,
    canStartExercise,
    remainingToday
  };
}