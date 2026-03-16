import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { avatarColors } from "@/lib/constants";
import { Plus, CheckCircle2, Circle, Clock } from "lucide-react";
import type {
  Dentist,
  Evaluation,
  EvaluationWorkflow,
  Clinic,
} from "@shared/schema";

// --- Constants ---

const KANBAN_COLUMNS = [
  { status: "draft", label: "未着手", color: "bg-gray-100 dark:bg-gray-800" },
  { status: "self_eval", label: "自己評価中", color: "bg-blue-50 dark:bg-blue-900/20" },
  { status: "primary_eval", label: "一次評価中", color: "bg-amber-50 dark:bg-amber-900/20" },
  { status: "final_eval", label: "最終評価中", color: "bg-purple-50 dark:bg-purple-900/20" },
  { status: "completed", label: "完了", color: "bg-green-50 dark:bg-green-900/20" },
] as const;

const PHASES = [
  { key: "self", label: "本人自己評価" },
  { key: "primary", label: "院長一次評価" },
  { key: "final", label: "理事長最終承認" },
] as const;

const SCORE_FIELDS = [
  { key: "technicalScore", label: "技術力" },
  { key: "patientCareScore", label: "患者対応" },
  { key: "teamworkScore", label: "チームワーク" },
  { key: "leadershipScore", label: "リーダーシップ" },
  { key: "growthScore", label: "成長意欲" },
] as const;

type ScoreFieldKey = (typeof SCORE_FIELDS)[number]["key"];

// --- Component ---

export default function EvaluationWorkflowPage() {
  const [newDialogOpen, setNewDialogOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedEvaluation, setSelectedEvaluation] = useState<Evaluation | null>(null);
  const [period, setPeriod] = useState("");
  const [selectedDentistIds, setSelectedDentistIds] = useState<number[]>([]);

  // Score form state for detail dialog
  const [scores, setScores] = useState<Record<ScoreFieldKey, number>>({
    technicalScore: 3,
    patientCareScore: 3,
    teamworkScore: 3,
    leadershipScore: 3,
    growthScore: 3,
  });
  const [strengths, setStrengths] = useState("");
  const [improvements, setImprovements] = useState("");
  const [goals, setGoals] = useState("");

  // --- Queries ---

  const { data: evaluations, isLoading: loadingEvals } = useQuery<Evaluation[]>({
    queryKey: ["/api/evaluations"],
    queryFn: () => apiRequest("GET", "/api/evaluations").then((r) => r.json()),
  });

  const { data: workflows, isLoading: loadingWorkflows } = useQuery<EvaluationWorkflow[]>({
    queryKey: ["/api/evaluation-workflows"],
    queryFn: () => apiRequest("GET", "/api/evaluation-workflows").then((r) => r.json()),
  });

  const { data: dentists, isLoading: loadingDentists } = useQuery<Dentist[]>({
    queryKey: ["/api/dentists"],
    queryFn: () => apiRequest("GET", "/api/dentists").then((r) => r.json()),
  });

  const { data: clinics } = useQuery<Clinic[]>({
    queryKey: ["/api/clinics"],
    queryFn: () => apiRequest("GET", "/api/clinics").then((r) => r.json()),
  });

  const isLoading = loadingEvals || loadingWorkflows || loadingDentists;

  // --- Helpers ---

  const getDentist = (id: number) => dentists?.find((d) => d.id === id);

  const getWorkflowsForEval = (evalId: number) =>
    workflows?.filter((w) => w.evaluationId === evalId) ?? [];

  const getPhaseStatus = (evalId: number, phase: string) => {
    const wf = workflows?.find((w) => w.evaluationId === evalId && w.phase === phase);
    return wf?.status ?? "pending";
  };

  const findClinicDirector = (clinicId: number | null): number => {
    if (!clinicId || !dentists) return 1;
    const director = dentists.find(
      (d) => d.clinicId === clinicId && d.position === "院長"
    );
    return director?.id ?? 1;
  };

  const getCurrentPhase = (evaluation: Evaluation): string => {
    switch (evaluation.status) {
      case "self_eval":
        return "self";
      case "primary_eval":
        return "primary";
      case "final_eval":
        return "final";
      default:
        return "self";
    }
  };

  const getNextStatus = (currentStatus: string): string | null => {
    switch (currentStatus) {
      case "self_eval":
        return "primary_eval";
      case "primary_eval":
        return "final_eval";
      case "final_eval":
        return "completed";
      default:
        return null;
    }
  };

  // Group evaluations by status for kanban
  const evalsByStatus = KANBAN_COLUMNS.reduce(
    (acc, col) => {
      acc[col.status] = evaluations?.filter((e) => e.status === col.status) ?? [];
      return acc;
    },
    {} as Record<string, Evaluation[]>
  );

  // --- Mutations ---

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/evaluations"] });
    queryClient.invalidateQueries({ queryKey: ["/api/evaluation-workflows"] });
  };

  const createEvaluationMutation = useMutation({
    mutationFn: async () => {
      for (const dentistId of selectedDentistIds) {
        const dentist = getDentist(dentistId);
        // Create evaluation
        const evalRes = await apiRequest("POST", "/api/evaluations", {
          dentistId,
          period,
          status: "self_eval",
        });
        const newEval: Evaluation = await evalRes.json();

        // Create 3 workflow records
        const directorId = findClinicDirector(dentist?.clinicId ?? null);

        await apiRequest("POST", "/api/evaluation-workflows", {
          evaluationId: newEval.id,
          phase: "self",
          status: "pending",
          assigneeId: dentistId,
        });
        await apiRequest("POST", "/api/evaluation-workflows", {
          evaluationId: newEval.id,
          phase: "primary",
          status: "pending",
          assigneeId: directorId,
        });
        await apiRequest("POST", "/api/evaluation-workflows", {
          evaluationId: newEval.id,
          phase: "final",
          status: "pending",
          assigneeId: 1, // 理事長
        });
      }
    },
    onSuccess: () => {
      invalidateAll();
      setNewDialogOpen(false);
      setPeriod("");
      setSelectedDentistIds([]);
    },
  });

  const submitPhaseMutation = useMutation({
    mutationFn: async () => {
      if (!selectedEvaluation) return;

      const currentPhase = getCurrentPhase(selectedEvaluation);
      const currentWorkflow = workflows?.find(
        (w) => w.evaluationId === selectedEvaluation.id && w.phase === currentPhase
      );
      if (!currentWorkflow) return;

      const nextEvalStatus = getNextStatus(selectedEvaluation.status ?? "");
      const isApproval = currentPhase === "final";

      // Update current workflow step
      await apiRequest("PATCH", `/api/evaluation-workflows/${currentWorkflow.id}`, {
        status: isApproval ? "approved" : "submitted",
        submittedAt: new Date().toISOString(),
      });

      // Update evaluation with scores and advance phase
      const overallScore = Math.round(
        (scores.technicalScore +
          scores.patientCareScore +
          scores.teamworkScore +
          scores.leadershipScore +
          scores.growthScore) /
          5
      );

      let overallRank = "C";
      if (overallScore >= 5) overallRank = "S";
      else if (overallScore >= 4) overallRank = "A";
      else if (overallScore >= 3) overallRank = "B";
      else if (overallScore >= 2) overallRank = "C";
      else overallRank = "D";

      await apiRequest("PATCH", `/api/evaluations/${selectedEvaluation.id}`, {
        ...scores,
        overallScore,
        overallRank,
        strengths,
        improvements,
        goals,
        status: nextEvalStatus ?? "completed",
      });
    },
    onSuccess: () => {
      invalidateAll();
      setDetailDialogOpen(false);
      setSelectedEvaluation(null);
    },
  });

  // --- Event Handlers ---

  const handleCardClick = (evaluation: Evaluation) => {
    setSelectedEvaluation(evaluation);
    // Pre-fill form with existing scores
    setScores({
      technicalScore: evaluation.technicalScore ?? 3,
      patientCareScore: evaluation.patientCareScore ?? 3,
      teamworkScore: evaluation.teamworkScore ?? 3,
      leadershipScore: evaluation.leadershipScore ?? 3,
      growthScore: evaluation.growthScore ?? 3,
    });
    setStrengths(evaluation.strengths ?? "");
    setImprovements(evaluation.improvements ?? "");
    setGoals(evaluation.goals ?? "");
    setDetailDialogOpen(true);
  };

  const toggleDentistSelection = (dentistId: number) => {
    setSelectedDentistIds((prev) =>
      prev.includes(dentistId)
        ? prev.filter((id) => id !== dentistId)
        : [...prev, dentistId]
    );
  };

  // --- Phase Indicator ---

  function PhaseIndicator({ evaluationId }: { evaluationId: number }) {
    return (
      <div className="flex items-center gap-1">
        {PHASES.map((phase, idx) => {
          const status = getPhaseStatus(evaluationId, phase.key);
          let colorClass = "text-muted-foreground/40"; // pending
          let Icon = Circle;
          if (status === "submitted") {
            colorClass = "text-amber-500";
            Icon = Clock;
          } else if (status === "approved") {
            colorClass = "text-green-500";
            Icon = CheckCircle2;
          }
          return (
            <div key={phase.key} className="flex items-center">
              {idx > 0 && (
                <div className="w-2 h-px bg-muted-foreground/30 mx-0.5" />
              )}
              <Icon className={`h-3.5 w-3.5 ${colorClass}`} />
            </div>
          );
        })}
      </div>
    );
  }

  // --- Step Progress for Detail Dialog ---

  function StepProgress({ evaluation }: { evaluation: Evaluation }) {
    const currentPhase = getCurrentPhase(evaluation);
    return (
      <div className="flex items-center justify-between mb-6">
        {PHASES.map((phase, idx) => {
          const status = getPhaseStatus(evaluation.id, phase.key);
          const isCurrent = phase.key === currentPhase;
          const isCompleted = status === "submitted" || status === "approved";

          let bgClass = "bg-muted text-muted-foreground";
          if (isCompleted) bgClass = "bg-green-500 text-white";
          else if (isCurrent) bgClass = "bg-primary text-primary-foreground";

          return (
            <div key={phase.key} className="flex items-center flex-1">
              <div className="flex flex-col items-center flex-1">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${bgClass}`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    idx + 1
                  )}
                </div>
                <span className="text-xs mt-1 text-center whitespace-nowrap">
                  {phase.label}
                </span>
                <Badge
                  variant="outline"
                  className={`text-[10px] mt-0.5 ${
                    status === "approved"
                      ? "border-green-300 text-green-700 dark:text-green-400"
                      : status === "submitted"
                        ? "border-amber-300 text-amber-700 dark:text-amber-400"
                        : "border-muted"
                  }`}
                >
                  {status === "approved"
                    ? "承認済"
                    : status === "submitted"
                      ? "提出済"
                      : "未着手"}
                </Badge>
              </div>
              {idx < PHASES.length - 1 && (
                <div
                  className={`h-px flex-1 mx-2 ${
                    isCompleted ? "bg-green-500" : "bg-muted"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    );
  }

  // --- Render ---

  return (
    <div className="space-y-6 max-w-[1400px]">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">評価ワークフロー</h1>
          <p className="text-sm text-muted-foreground mt-1">
            評価プロセスの進行管理
          </p>
        </div>
        <Button onClick={() => setNewDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-1" />
          新規評価開始
        </Button>
      </div>

      {/* Kanban Board */}
      {isLoading ? (
        <div className="grid grid-cols-5 gap-3">
          {KANBAN_COLUMNS.map((col) => (
            <div key={col.status} className="space-y-3">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {KANBAN_COLUMNS.map((col) => {
            const colEvals = evalsByStatus[col.status] ?? [];
            return (
              <div key={col.status} className="space-y-2">
                {/* Column Header */}
                <div
                  className={`rounded-lg px-3 py-2 ${col.color}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{col.label}</span>
                    <Badge variant="secondary" className="text-xs">
                      {colEvals.length}
                    </Badge>
                  </div>
                </div>

                {/* Column Cards */}
                <ScrollArea className="h-[calc(100vh-240px)]">
                  <div className="space-y-2 pr-2">
                    {colEvals.map((evaluation) => {
                      const dentist = getDentist(evaluation.dentistId);
                      if (!dentist) return null;
                      const colorIndex =
                        (dentist.id - 1) % avatarColors.length;

                      return (
                        <Card
                          key={evaluation.id}
                          className="cursor-pointer hover:border-primary/50 hover:shadow-sm transition-all"
                          onClick={() => handleCardClick(evaluation)}
                        >
                          <CardContent className="p-3">
                            <div className="flex items-center gap-2 mb-2">
                              <Avatar
                                className={`h-7 w-7 ${avatarColors[colorIndex]} text-white shrink-0`}
                              >
                                <AvatarFallback
                                  className={`${avatarColors[colorIndex]} text-white text-xs font-bold`}
                                >
                                  {dentist.lastName.charAt(0)}
                                </AvatarFallback>
                              </Avatar>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium truncate">
                                  {dentist.lastName} {dentist.firstName}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-muted-foreground">
                                {evaluation.period}
                              </span>
                              <PhaseIndicator evaluationId={evaluation.id} />
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                    {colEvals.length === 0 && (
                      <div className="text-center py-8 text-xs text-muted-foreground">
                        該当なし
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </div>
            );
          })}
        </div>
      )}

      {/* New Evaluation Dialog */}
      <Dialog open={newDialogOpen} onOpenChange={setNewDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>新規評価開始</DialogTitle>
            <DialogDescription>
              評価期間と対象者を選択してください
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Period Input */}
            <div className="space-y-2">
              <Label htmlFor="period">評価期間</Label>
              <Input
                id="period"
                placeholder="例: 2025年度下期"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
              />
            </div>

            {/* Dentist Multi-Select */}
            <div className="space-y-2">
              <Label>対象歯科医師</Label>
              <ScrollArea className="h-56 border rounded-md p-3">
                <div className="space-y-2">
                  {dentists?.map((dentist) => {
                    const colorIndex =
                      (dentist.id - 1) % avatarColors.length;
                    const clinic = clinics?.find(
                      (c) => c.id === dentist.clinicId
                    );
                    return (
                      <div
                        key={dentist.id}
                        className="flex items-center gap-3 py-1"
                      >
                        <Checkbox
                          id={`dentist-${dentist.id}`}
                          checked={selectedDentistIds.includes(dentist.id)}
                          onCheckedChange={() =>
                            toggleDentistSelection(dentist.id)
                          }
                        />
                        <Avatar
                          className={`h-6 w-6 ${avatarColors[colorIndex]} text-white`}
                        >
                          <AvatarFallback
                            className={`${avatarColors[colorIndex]} text-white text-xs font-bold`}
                          >
                            {dentist.lastName.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <label
                          htmlFor={`dentist-${dentist.id}`}
                          className="text-sm cursor-pointer flex-1"
                        >
                          {dentist.lastName} {dentist.firstName}
                          {clinic && (
                            <span className="text-xs text-muted-foreground ml-1">
                              ({clinic.name})
                            </span>
                          )}
                        </label>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
              {selectedDentistIds.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {selectedDentistIds.length}名選択中
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setNewDialogOpen(false)}
            >
              キャンセル
            </Button>
            <Button
              onClick={() => createEvaluationMutation.mutate()}
              disabled={
                !period.trim() ||
                selectedDentistIds.length === 0 ||
                createEvaluationMutation.isPending
              }
            >
              {createEvaluationMutation.isPending
                ? "作成中..."
                : `${selectedDentistIds.length}名の評価を開始`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Evaluation Detail Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedEvaluation && (() => {
            const dentist = getDentist(selectedEvaluation.dentistId);
            const currentPhase = getCurrentPhase(selectedEvaluation);
            const isCompleted = selectedEvaluation.status === "completed";
            const colorIndex = dentist
              ? (dentist.id - 1) % avatarColors.length
              : 0;

            return (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3">
                    {dentist && (
                      <Avatar
                        className={`h-8 w-8 ${avatarColors[colorIndex]} text-white`}
                      >
                        <AvatarFallback
                          className={`${avatarColors[colorIndex]} text-white font-bold`}
                        >
                          {dentist.lastName.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <span>
                      {dentist
                        ? `${dentist.lastName} ${dentist.firstName}`
                        : ""}
                      の評価
                    </span>
                  </DialogTitle>
                  <DialogDescription>
                    {selectedEvaluation.period}
                  </DialogDescription>
                </DialogHeader>

                {/* Step Progress */}
                <StepProgress evaluation={selectedEvaluation} />

                {/* Current Phase Label */}
                {!isCompleted && (
                  <div className="mb-2">
                    <Badge>
                      {PHASES.find((p) => p.key === currentPhase)?.label ??
                        currentPhase}
                    </Badge>
                  </div>
                )}

                {/* Score Inputs */}
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {SCORE_FIELDS.map((field) => (
                      <div key={field.key} className="space-y-1">
                        <Label className="text-xs">{field.label}</Label>
                        <Select
                          value={String(scores[field.key])}
                          onValueChange={(val) =>
                            setScores((prev) => ({
                              ...prev,
                              [field.key]: parseInt(val),
                            }))
                          }
                          disabled={isCompleted}
                        >
                          <SelectTrigger className="h-9">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {[1, 2, 3, 4, 5].map((n) => (
                              <SelectItem key={n} value={String(n)}>
                                {n} -{" "}
                                {n === 1
                                  ? "要改善"
                                  : n === 2
                                    ? "やや不足"
                                    : n === 3
                                      ? "標準"
                                      : n === 4
                                        ? "優秀"
                                        : "卓越"}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ))}
                  </div>

                  {/* Text Areas */}
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <Label className="text-xs">強み・良い点</Label>
                      <Textarea
                        placeholder="評価対象者の強みや優れた点を記入..."
                        value={strengths}
                        onChange={(e) => setStrengths(e.target.value)}
                        rows={2}
                        disabled={isCompleted}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">改善点</Label>
                      <Textarea
                        placeholder="改善が必要な点を記入..."
                        value={improvements}
                        onChange={(e) => setImprovements(e.target.value)}
                        rows={2}
                        disabled={isCompleted}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">今後の目標</Label>
                      <Textarea
                        placeholder="次期に向けた目標を記入..."
                        value={goals}
                        onChange={(e) => setGoals(e.target.value)}
                        rows={2}
                        disabled={isCompleted}
                      />
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                {!isCompleted && (
                  <DialogFooter className="mt-4">
                    <Button
                      variant="outline"
                      onClick={() => setDetailDialogOpen(false)}
                    >
                      キャンセル
                    </Button>
                    <Button
                      onClick={() => submitPhaseMutation.mutate()}
                      disabled={submitPhaseMutation.isPending}
                    >
                      {submitPhaseMutation.isPending
                        ? "送信中..."
                        : currentPhase === "final"
                          ? "承認して完了"
                          : "提出"}
                    </Button>
                  </DialogFooter>
                )}

                {isCompleted && (
                  <div className="text-center py-2">
                    <Badge
                      variant="outline"
                      className="border-green-300 text-green-700 dark:text-green-400"
                    >
                      評価完了
                    </Badge>
                    {selectedEvaluation.overallRank && (
                      <p className="text-sm mt-2">
                        総合ランク:{" "}
                        <span className="font-bold text-lg">
                          {selectedEvaluation.overallRank}
                        </span>
                      </p>
                    )}
                  </div>
                )}
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
