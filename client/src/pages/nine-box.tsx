import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Link } from "wouter";
import { Grid3x3 } from "lucide-react";
import type { Dentist, Evaluation, Clinic } from "@shared/schema";

const avatarColors = [
  "bg-teal-500", "bg-blue-500", "bg-purple-500", "bg-rose-500",
  "bg-amber-500", "bg-emerald-500", "bg-indigo-500", "bg-orange-500",
];

// 9-box labels: rows (top to bottom) = high/mid/low technical, cols (left to right) = low/mid/high growth
const boxLabels: Record<string, { label: string; color: string }> = {
  "high-high": { label: "スター", color: "bg-amber-100 dark:bg-amber-900/30 border-amber-300 dark:border-amber-600" },
  "high-mid": { label: "実力者", color: "bg-blue-100 dark:bg-blue-900/30 border-blue-300 dark:border-blue-600" },
  "high-low": { label: "熟練者", color: "bg-sky-100 dark:bg-sky-900/30 border-sky-300 dark:border-sky-600" },
  "mid-high": { label: "期待の星", color: "bg-emerald-100 dark:bg-emerald-900/30 border-emerald-300 dark:border-emerald-600" },
  "mid-mid": { label: "中堅", color: "bg-slate-100 dark:bg-slate-800/50 border-slate-300 dark:border-slate-600" },
  "mid-low": { label: "要育成", color: "bg-orange-100 dark:bg-orange-900/30 border-orange-300 dark:border-orange-600" },
  "low-high": { label: "ポテンシャル", color: "bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-600" },
  "low-mid": { label: "要フォロー", color: "bg-rose-100 dark:bg-rose-900/30 border-rose-300 dark:border-rose-600" },
  "low-low": { label: "要注意", color: "bg-red-100 dark:bg-red-900/30 border-red-300 dark:border-red-600" },
};

function getLevel(score: number): "high" | "mid" | "low" {
  if (score >= 4.5) return "high";
  if (score >= 3) return "mid";
  return "low";
}

export default function NineBoxPage() {
  const { data: dentists, isLoading: l1 } = useQuery<Dentist[]>({
    queryKey: ["/api/dentists"],
    queryFn: () => apiRequest("GET", "/api/dentists").then(r => r.json()),
  });
  const { data: evaluations, isLoading: l2 } = useQuery<Evaluation[]>({
    queryKey: ["/api/evaluations"],
    queryFn: () => apiRequest("GET", "/api/evaluations").then(r => r.json()),
  });
  const { data: clinics } = useQuery<Clinic[]>({
    queryKey: ["/api/clinics"],
    queryFn: () => apiRequest("GET", "/api/clinics").then(r => r.json()),
  });

  const isLoading = l1 || l2;

  // Map dentists to their latest evaluation
  const dentistEvals: Array<{ dentist: Dentist; eval: Evaluation; techLevel: "high" | "mid" | "low"; growthLevel: "high" | "mid" | "low" }> = [];
  if (dentists && evaluations) {
    const evalMap = new Map<number, Evaluation>();
    evaluations.forEach(e => {
      const existing = evalMap.get(e.dentistId);
      if (!existing || (e.evaluationDate && existing.evaluationDate && e.evaluationDate > existing.evaluationDate)) {
        evalMap.set(e.dentistId, e);
      }
    });
    dentists.forEach(d => {
      const ev = evalMap.get(d.id);
      if (ev && ev.technicalScore !== null && ev.growthScore !== null) {
        dentistEvals.push({
          dentist: d,
          eval: ev,
          techLevel: getLevel(ev.technicalScore!),
          growthLevel: getLevel(ev.growthScore!),
        });
      }
    });
  }

  // Group into 9 boxes
  const boxes: Record<string, typeof dentistEvals> = {};
  (["high", "mid", "low"] as const).forEach(tech => {
    (["low", "mid", "high"] as const).forEach(growth => {
      boxes[`${tech}-${growth}`] = [];
    });
  });
  dentistEvals.forEach(de => {
    const key = `${de.techLevel}-${de.growthLevel}`;
    boxes[key].push(de);
  });

  const techLevels = ["high", "mid", "low"] as const;
  const growthLevels = ["low", "mid", "high"] as const;
  const techLabels = { high: "高", mid: "中", low: "低" };
  const growthLabels = { low: "低", mid: "中", high: "高" };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold" data-testid="text-page-title">9ボックス</h1>
        <p className="text-sm text-muted-foreground mt-1">技術力 × 成長性で医師を分類（カオナビ風マトリクス）</p>
      </div>

      {isLoading ? (
        <Skeleton className="h-[500px] w-full" />
      ) : (
        <Card>
          <CardContent className="p-4 sm:p-6">
            <div className="flex">
              {/* Y-axis label */}
              <div className="flex items-center justify-center w-8 shrink-0">
                <span className="text-xs font-semibold text-muted-foreground -rotate-90 whitespace-nowrap">技術力</span>
              </div>

              <div className="flex-1 min-w-0">
                {/* Grid */}
                <div className="grid grid-cols-3 gap-2">
                  {techLevels.map((tech) =>
                    growthLevels.map((growth) => {
                      const key = `${tech}-${growth}`;
                      const box = boxLabels[key];
                      const items = boxes[key];
                      return (
                        <div
                          key={key}
                          className={`relative border rounded-lg p-3 min-h-[120px] ${box.color}`}
                          data-testid={`box-${key}`}
                        >
                          <div className="text-[10px] font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                            {box.label}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {items.map(({ dentist, eval: ev }) => {
                              const colorIndex = (dentist.id - 1) % avatarColors.length;
                              const clinic = clinics?.find(c => c.id === dentist.clinicId);
                              return (
                                <Tooltip key={dentist.id}>
                                  <TooltipTrigger asChild>
                                    <Link href={`/dentists/${dentist.id}`}>
                                      <div className="cursor-pointer group" data-testid={`avatar-dentist-${dentist.id}`}>
                                        <Avatar className={`h-10 w-10 ${avatarColors[colorIndex]} text-white ring-2 ring-white dark:ring-gray-800 group-hover:ring-primary transition-all`}>
                                          <AvatarFallback className={`${avatarColors[colorIndex]} text-white text-xs font-bold`}>
                                            {dentist.lastName.charAt(0)}
                                          </AvatarFallback>
                                        </Avatar>
                                        <p className="text-[10px] text-center mt-0.5 font-medium truncate max-w-[40px]">
                                          {dentist.lastName}
                                        </p>
                                      </div>
                                    </Link>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <div className="text-xs">
                                      <p className="font-semibold">{dentist.lastName} {dentist.firstName}</p>
                                      <p className="text-muted-foreground">{dentist.position} / {clinic?.name?.replace("さくら歯科 ", "")}</p>
                                      <p>技術力: {ev.technicalScore} / 成長性: {ev.growthScore}</p>
                                      <p>総合ランク: {ev.overallRank}</p>
                                    </div>
                                  </TooltipContent>
                                </Tooltip>
                              );
                            })}
                            {items.length === 0 && (
                              <span className="text-xs text-muted-foreground/50">-</span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* X-axis labels */}
                <div className="grid grid-cols-3 gap-2 mt-2">
                  {growthLevels.map((g) => (
                    <div key={g} className="text-center">
                      <span className="text-xs font-medium text-muted-foreground">{growthLabels[g]}</span>
                    </div>
                  ))}
                </div>
                <div className="text-center mt-1">
                  <span className="text-xs font-semibold text-muted-foreground">成長性</span>
                </div>
              </div>

              {/* Y-axis labels on the right */}
              <div className="flex flex-col justify-between w-8 shrink-0 py-2">
                {techLevels.map((t) => (
                  <div key={t} className="flex items-center justify-center">
                    <span className="text-xs font-medium text-muted-foreground">{techLabels[t]}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Legend */}
            <div className="mt-6 pt-4 border-t border-border">
              <p className="text-xs font-semibold text-muted-foreground mb-2">凡例</p>
              <div className="flex flex-wrap gap-3">
                {Object.entries(boxLabels).map(([key, { label, color }]) => (
                  <div key={key} className="flex items-center gap-1.5">
                    <div className={`w-3 h-3 rounded-sm border ${color}`} />
                    <span className="text-xs text-muted-foreground">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
