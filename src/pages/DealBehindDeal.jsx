import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Handshake, Sparkles } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import EditExerciseDialog from "@/components/EditExerciseDialog";
import DealExerciseList from "@/components/deal/DealExerciseList";
import DealExerciseModal from "@/components/deal/DealExerciseModal";
import DealLevelTabs from "@/components/deal/DealLevelTabs";
import DealProtocolGuide from "@/components/deal/DealProtocolGuide";
import DeleteDealExerciseDialog from "@/components/deal/DeleteDealExerciseDialog";
import GenerateDealExerciseDialog from "@/components/deal/GenerateDealExerciseDialog";
import { DEAL_TYPE } from "@/lib/dealBehindDeal";
import { LEVELS, normalizeLevel } from "@/lib/levels";

export default function DealBehindDeal() {
  const [user, setUser] = useState(null);
  const [level, setLevel] = useState("novice");
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [showGenerate, setShowGenerate] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser);
  }, []);

  const { data: skills = [] } = useQuery({
    queryKey: ["userSkills", user?.email, DEAL_TYPE],
    queryFn: () => base44.entities.UserSkills.filter({ user_email: user.email, exercise_type: DEAL_TYPE }),
    enabled: !!user,
  });
  const { data: progress = [] } = useQuery({
    queryKey: ["userProgress", user?.email],
    queryFn: () => base44.entities.UserProgress.filter({ user_email: user.email }),
    enabled: !!user,
  });

  const isAdmin = user?.role === "admin";
  const userLevelIndex = LEVELS.indexOf(normalizeLevel(skills[0]?.current_level || "novice"));
  // Novice and Beginner are always open; admins can review every level
  const isUnlocked = (value) => isAdmin || LEVELS.indexOf(value) <= Math.max(1, userLevelIndex);
  const getProgress = (exerciseId) => progress.find((p) => p.exercise_id === exerciseId);

  const closeExercise = () => {
    setSelected(null);
    queryClient.invalidateQueries({ queryKey: ["userSkills"] });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-slate-50 to-emerald-50 p-4 pb-16 md:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex items-center gap-3">
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-teal-600 shadow-lg">
            <Handshake className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-900 md:text-4xl">Real Deal</h1>
            <p className="text-slate-600">Incentive & second-order thinking: find the deal behind the deal</p>
          </div>
        </header>

        <DealLevelTabs selected={level} onSelect={setLevel} isUnlocked={isUnlocked} />

        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={() => setShowGuide(true)}><BookOpen /> Protocol Guide</Button>
          {isAdmin && (
            <Button onClick={() => setShowGenerate(true)} className="bg-teal-600 text-white hover:bg-teal-700">
              <Sparkles /> Generate Exercise
            </Button>
          )}
        </div>

        <DealExerciseList
          level={level}
          getProgress={getProgress}
          isAdmin={isAdmin}
          onOpen={setSelected}
          onEdit={setEditing}
          onDelete={setDeleting}
        />
      </div>

      <DealProtocolGuide open={showGuide} onClose={() => setShowGuide(false)} />
      {selected && (
        <DealExerciseModal
          exercise={selected}
          progress={getProgress(selected.id)}
          allProgress={progress}
          user={user}
          onClose={closeExercise}
        />
      )}
      {showGenerate && (
        <GenerateDealExerciseDialog
          initialLevel={level}
          onGenerated={(newLevel) => { setLevel(newLevel); setShowGenerate(false); }}
          onClose={() => setShowGenerate(false)}
        />
      )}
      {editing && <EditExerciseDialog exercise={editing} onClose={() => setEditing(null)} />}
      {deleting && <DeleteDealExerciseDialog exercise={deleting} onClose={() => setDeleting(null)} />}
    </div>
  );
}