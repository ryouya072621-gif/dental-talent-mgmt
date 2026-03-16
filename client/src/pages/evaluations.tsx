import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { BarChart3 } from "lucide-react";
import type { Dentist, Evaluation } from "@shared/schema";

const rankColors: Record<string, string> = {
  S: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  A: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  B: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  C: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  D: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
};

const avatarColors = [
  "bg-teal-500", "bg-blue-500", "bg-purple-500", "bg-rose-500",
  "bg-amber-500", "bg-emerald-500", "bg-indigo-500", "bg-orange-500",
];

export default function EvaluationsPage() {
  const { data: dentists, isLoading: loadingDentists } = useQuery<Dentist[]>({
    queryKey: ["/api/dentists"],
    queryFn: () => apiRequest("GET", "/api/dentists").then(r => r.json()),
  });

  const dentistIds = dentists?.map(d => d.id) ?? [];
  const { data: allEvals, isLoading: loadingEvals } = useQuery<Record<number, Evaluation[]>>({
    queryKey: ["/api/all-evaluations", dentistIds.join(",")],
    queryFn: async () => {
      const result: Record<number, Evaluation[]> = {};
      await Promise.all(
        dentistIds.map(async (id) => {
          const res = await apiRequest("GET", `/api/dentists/${id}/evaluations`);
          result[id] = await res.json();
        })
      );
      return result;
    },
    enabled: dentistIds.length > 0,
  });

  const isLoading = loadingDentists || loadingEvals;

  // Build eval summary
  const evalSummary: Array<{ dentist: Dentist; evaluation: Evaluation }> = [];
  if (dentists && allEvals) {
    dentists.forEach(d => {
      const evals = allEvals[d.id] ?? [];
      if (evals.length > 0) {
        // Most recent evaluation
        evalSummary.push({ dentist: d, evaluation: evals[evals.length - 1] });
      }
    });
  }

  // Rank distribution
  const rankCounts: Record<string, number> = { S: 0, A: 0, B: 0, C: 0, D: 0 };
  evalSummary.forEach(({ evaluation }) => {
    if (evaluation.overallRank) {
      rankCounts[evaluation.overallRank] = (rankCounts[evaluation.overallRank] || 0) + 1;
    }
  });

  // Sort by rank
  const rankOrder = ["S", "A", "B", "C", "D"];
  const sortedSummary = [...evalSummary].sort((a, b) => {
    const aIdx = rankOrder.indexOf(a.evaluation.overallRank || "D");
    const bIdx = rankOrder.indexOf(b.evaluation.overallRank || "D");
    return aIdx - bIdx;
  });

  // Dentists without evaluation
  const evaluatedIds = new Set(evalSummary.map(e => e.dentist.id));
  const unevaluated = dentists?.filter(d => !evaluatedIds.has(d.id)) ?? [];

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-xl font-bold" data-testid="text-page-title">人事評価</h1>
        <p className="text-sm text-muted-foreground mt-1">歯科医師の評価結果と目標管理</p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      ) : (
        <>
          {/* Rank Distribution */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" />
                ランク分布
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-end gap-4 h-24">
                {rankOrder.map(rank => {
                  const count = rankCounts[rank];
                  const maxCount = Math.max(...Object.values(rankCounts), 1);
                  const height = count > 0 ? Math.max((count / maxCount) * 100, 15) : 0;
                  return (
                    <div key={rank} className="flex-1 flex flex-col items-center gap-1">
                      {count > 0 && (
                        <span className="text-xs font-medium tabular-nums">{count}</span>
                      )}
                      <div
                        className="w-full rounded-t-sm bg-primary/20 transition-all"
                        style={{ height: `${height}%` }}
                      >
                        <div
                          className="w-full h-full rounded-t-sm bg-primary transition-all"
                          style={{ opacity: count > 0 ? 1 : 0.1 }}
                        />
                      </div>
                      <Badge variant="outline" className={`text-xs ${rankColors[rank]}`}>{rank}</Badge>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Evaluation Cards */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-muted-foreground">評価済み ({sortedSummary.length}名)</h2>
            {sortedSummary.map(({ dentist, evaluation }) => {
              const colorIndex = (dentist.id - 1) % avatarColors.length;
              return (
                <Link key={dentist.id} href={`/dentists/${dentist.id}`}>
                  <Card className="cursor-pointer hover:border-primary/50 transition-colors" data-testid={`card-eval-${dentist.id}`}>
                    <CardContent className="p-4 flex items-center gap-4">
                      <Avatar className={`h-10 w-10 ${avatarColors[colorIndex]} text-white shrink-0`}>
                        <AvatarFallback className={`${avatarColors[colorIndex]} text-white font-bold`}>
                          {dentist.lastName.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold">{dentist.lastName} {dentist.firstName}</span>
                          <span className="text-xs text-muted-foreground">{dentist.position}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">{evaluation.period}</p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right hidden sm:block">
                          <div className="flex gap-2 text-xs text-muted-foreground">
                            <span>技術{evaluation.technicalScore}</span>
                            <span>患者{evaluation.patientCareScore}</span>
                            <span>TW{evaluation.teamworkScore}</span>
                          </div>
                        </div>
                        {evaluation.overallRank && (
                          <Badge className={`text-sm font-bold min-w-[2rem] justify-center ${rankColors[evaluation.overallRank]}`}>
                            {evaluation.overallRank}
                          </Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>

          {/* Unevaluated */}
          {unevaluated.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground">未評価 ({unevaluated.length}名)</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {unevaluated.map(d => {
                  const colorIndex = (d.id - 1) % avatarColors.length;
                  return (
                    <Link key={d.id} href={`/dentists/${d.id}`}>
                      <Card className="cursor-pointer hover:border-primary/50 transition-colors">
                        <CardContent className="p-3 flex items-center gap-3">
                          <Avatar className={`h-8 w-8 ${avatarColors[colorIndex]} text-white`}>
                            <AvatarFallback className={`${avatarColors[colorIndex]} text-white text-xs font-bold`}>
                              {d.lastName.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{d.lastName} {d.firstName}</p>
                            <p className="text-xs text-muted-foreground">{d.position}</p>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
