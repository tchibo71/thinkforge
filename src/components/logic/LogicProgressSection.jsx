import React from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Target, TrendingUp, BookOpen, CheckCircle2 } from "lucide-react";

const LEVEL_COLORS = {
  beginner: "bg-green-100 text-green-700",
  intermediate: "bg-blue-100 text-blue-700",
  advanced: "bg-purple-100 text-purple-700",
  expert: "bg-orange-100 text-orange-700",
};

export default function LogicProgressSection({ user }) {
  const { data: sessions = [] } = useQuery({
    queryKey: ['logicSessions', user?.email],
    queryFn: () => user ? base44.entities.LogicSession.filter({ user_email: user.email }, '-created_date') : [],
    enabled: !!user,
    initialData: [],
  });

  const { data: mastery = [] } = useQuery({
    queryKey: ['conceptMastery', user?.email],
    queryFn: () => user ? base44.entities.LogicConceptMastery.filter({ user_email: user.email }) : [],
    enabled: !!user,
    initialData: [],
  });

  const completedSessions = sessions.filter(s => s.total_score != null);

  // Sessions by level
  const byLevel = { beginner: 0, intermediate: 0, advanced: 0, expert: 0 };
  const avgByLevel = { beginner: [], intermediate: [], advanced: [], expert: [] };
  completedSessions.forEach(s => {
    if (s.level && byLevel[s.level] !== undefined) {
      byLevel[s.level]++;
      avgByLevel[s.level].push(s.total_score);
    }
  });

  // Average by category
  const categoryAvg = (key) => {
    const vals = completedSessions.map(s => s[key]).filter(v => v != null);
    return vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
  };

  // Domain rotation
  const domainCounts = {};
  completedSessions.forEach(s => {
    if (s.domain) domainCounts[s.domain] = (domainCounts[s.domain] || 0) + 1;
  });

  // Level history
  const levelHistory = sessions.filter(s => s.difficulty_recommendation).slice(0, 8);

  const masteredConcepts = mastery.filter(m => m.mastered);
  const inProgressConcepts = mastery.filter(m => !m.mastered && m.times_encountered > 0);

  if (completedSessions.length === 0 && mastery.length === 0) return null;

  return (
    <div className="space-y-6 mt-8">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-lg flex items-center justify-center">
          <Target className="w-5 h-5 text-white" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Logic Rules Deep Stats</h2>
      </div>

      {/* Sessions by level + avg score */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {Object.entries(byLevel).map(([lvl, count]) => {
          const scores = avgByLevel[lvl];
          const avg = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
          return (
            <Card key={lvl} className="text-center">
              <CardContent className="p-4">
                <Badge className={`${LEVEL_COLORS[lvl]} mb-2 text-xs`}>{lvl}</Badge>
                <p className="text-2xl font-bold text-slate-900">{count}</p>
                <p className="text-xs text-slate-500">sessions</p>
                {avg !== null && (
                  <p className="text-sm font-semibold text-blue-600 mt-1">avg {avg}%</p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Category averages */}
      {completedSessions.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Average Score by Category
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { label: "Identification", key: "score_identification", max: 25 },
              { label: "Naming & Classification", key: "score_naming", max: 25 },
              { label: "Explanation Quality", key: "score_explanation", max: 25 },
              { label: "Reasoning Quality", key: "score_reasoning", max: 25 },
            ].map(({ label, key, max }) => {
              const avg = categoryAvg(key);
              const pct = (avg / max) * 100;
              return (
                <div key={key} className="flex items-center justify-between gap-3">
                  <span className="text-sm text-slate-600 w-40 shrink-0">{label}</span>
                  <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-400 to-cyan-500 rounded-full"
                      style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-sm font-semibold w-12 text-right">{avg}/{max}</span>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Concept mastery */}
      {mastery.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              Logic Concept Mastery
            </CardTitle>
          </CardHeader>
          <CardContent>
            {masteredConcepts.length > 0 && (
              <div className="mb-3">
                <p className="text-xs font-semibold text-green-700 mb-2 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Mastered ({masteredConcepts.length})
                </p>
                <div className="flex flex-wrap gap-1">
                  {masteredConcepts.map(m => (
                    <Badge key={m.id} className="bg-green-100 text-green-800 text-xs">{m.concept_name}</Badge>
                  ))}
                </div>
              </div>
            )}
            {inProgressConcepts.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-2">In Progress</p>
                <div className="space-y-1">
                  {inProgressConcepts.slice(0, 8).map(m => (
                    <div key={m.id} className="flex items-center justify-between text-xs">
                      <span className="text-slate-700">{m.concept_name}</span>
                      <div className="flex items-center gap-2">
                        <div className="flex gap-0.5">
                          {[0, 1, 2].map(i => (
                            <div key={i} className={`w-2 h-2 rounded-full ${i < m.consecutive_correct ? 'bg-blue-500' : 'bg-slate-200'}`} />
                          ))}
                        </div>
                        <span className="text-slate-400">{m.times_identified_correctly}/{m.times_encountered}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Domain rotation */}
      {Object.keys(domainCounts).length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Domain Training History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {Object.entries(domainCounts).map(([domain, count]) => (
                <div key={domain} className="flex items-center gap-1 bg-slate-100 rounded-full px-3 py-1 text-xs">
                  <span className="text-slate-700">{domain}</span>
                  <span className="font-bold text-slate-500">×{count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Level history */}
      {levelHistory.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Level Recommendation History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {levelHistory.map(s => (
                <div key={s.id} className="flex items-center justify-between text-xs bg-slate-50 rounded-lg p-2">
                  <div className="flex items-center gap-2">
                    <Badge className={`${LEVEL_COLORS[s.level]} text-xs`}>{s.level}</Badge>
                    <span className={`font-semibold ${
                      s.difficulty_recommendation === "ADVANCE" ? "text-green-600" :
                      s.difficulty_recommendation === "STEP DOWN" ? "text-orange-600" :
                      "text-blue-600"
                    }`}>{s.difficulty_recommendation}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-500">
                    <span>{s.total_score}%</span>
                    <span>{s.recommendation_accepted === true ? "✓ accepted" : s.recommendation_accepted === false ? "– declined" : "–"}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}