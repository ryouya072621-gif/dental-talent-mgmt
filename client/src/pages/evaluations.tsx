import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Link } from "wouter";
import { BarChart3, Plus, ClipboardCheck, Clock, CheckCircle2 } from "lucide-react";
import type { Dentist, Evaluation, EvaluationWorkflow } from "@shared/schema";
import { avatarColors, rankColors, rankOrder } from "@/lib/constants";

export default function EvaluationsPage() {
  const queryClient = useQueryClient();
  const [newEvalDentist, setNewEvalDentist] = useState("");
  const [newEvalDialogOpen, setNewEvalDialogOpen] = useState(false);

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

  const { data: workflows } = useQuery<EvaluationWorkflow[]>({
    queryKey: ["/api/evaluation-workflows"],
    queryFn: () => apiRequest("GET", "/api/evaluation-workflows").then(r => r.json()),
  });

  const createEvalMutation = useMutation({
    mutationFn: async (dentistId: number) => {
      const d = dentists?.find(dd => dd.id === dentistId);
      const evalRes = await apiRequest("POST", "/api/evaluations", {
        dentistId,
        period: "2025年度",
        status: "self_eval",
        evaluatorName: "",
      });
      const newEval = await evalRes.json();
      // Create 3-phase workflow
      await apiRequest("POST", "/api/evaluation-workflows", {
        evaluationId: newEval.id, phase: "self", status: "pending", assigneeId: dentistId,
      });
      const clinic = dentists?.find(dd => dd.id === dentistId)?.clinicId;
      const director = dentists?.find(dd => dd.clinicId === clinic && dd.position === "院長");
      await apiRequest("POST", "/api/evaluation-workflows", {
        evaluationId: newEval.id, phase: "primary", status: "pending", assigneeId: director?.id ?? dentistId,
      });
      const chairman = dentists?.find(dd => dd.position === "理事長");
      await apiRequest("POST", "/api/evaluation-workflows", {
        evaluationId: newEval.id, phase: "final", status: "pending", assigneeId: chairman?.id ?? dentistId,
      });
      return newEval;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/evaluations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/evaluation-workflows"] });
      queryClient.invalidateQueries({ queryKey: ["/api/all-evaluations"] });
      setNewEvalDialogOpen(false);
      setNewEvalDentist("");
    },
  });

  const isLoading = loadingDentists || loadingEvals;

  // Build eval summary
  const evalSummary: Array<{ dentist: Dentist; evaluation: Evaluation }> = [];
  if (dentists && allEvals) {
    dentists.forEach(d => {
      const evals = allEvals[d.id] ?? [];
      if (evals.length > 0) {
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

  const sortedSummary = [...evalSummary].sort((a, b) => {
    const aIdx = rankOrder.indexOf(a.evaluation.overallRank as any || "D");
    const bIdx = rankOrder.indexOf(b.evaluation.overallRank as any || "D");
    return aIdx - bIdx;
  });

  const evaluatedIds = new Set(evalSummary.map(e => e.dentist.id));
  const unevaluated = dentists?.filter(d => !evaluatedIds.has(d.id)) ?? [];

  // Workflow status counts
  const wfStatusCounts = { pending: 0, submitted: 0, approved: 0 };
  workflows?.forEach(w => {
    if (w.status in wfStatusCounts) {
      wfStatusCounts[w.status as keyof typeof wfStatusCounts]++;
    }
  });

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" data-testid="text-page-title">人事評価</h1>
          <p className="text-sm text-muted-foreground mt-1">歯科医師の評価結果と目標管理</p>
        </div>
        <Dialog open={newEvalDialogOpen} onOpenChange={setNewEvalDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-1" />
              新規評価開始
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>新規評価を開始</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                対象の歯科医師を選択すると、自己評価→院長評価→理事長評価の3段階ワークフローが自動生成されます。
              </p>
              <Select value={newEvalDentist} onValueChange={setNewEvalDentist}>
                <SelectTrigger>
                  <SelectValue placeholder="歯科医師を選択..." />
                </SelectTrigger>
                <SelectContent>
                  {dentists?.map(d => (
                    <SelectItem key={d.id} value={String(d.id)}>
                      {d.lastName} {d.firstName} ({d.employeeId})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                className="w-full"
                disabled={!newEvalDentist || createEvalMutation.isPending}
                onClick={() => createEvalMutation.mutate(Number(newEvalDentist))}
              >
                {createEvalMutation.isPending ? "作成中..." : "評価開始"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      ) : (
        <>
          {/* Workflow Status Summary */}
          {workflows && workflows.length > 0 && (
            <div className="grid grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <Clock className="h-5 w-5 text-gray-500" />
                  <div>
                    <p className="text-2xl font-bold tabular-nums">{wfStatusCounts.pending}</p>
                    <p className="text-xs text-muted-foreground">未着手</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <ClipboardCheck className="h-5 w-5 text-blue-500" />
                  <div>
                    <p className="text-2xl font-bold tabular-nums">{wfStatusCounts.submitted}</p>
                    <p className="text-xs text-muted-foreground">提出済</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="text-2xl font-bold tabular-nums">{wfStatusCounts.approved}</p>
                    <p className="text-xs text-muted-foreground">承認済</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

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
