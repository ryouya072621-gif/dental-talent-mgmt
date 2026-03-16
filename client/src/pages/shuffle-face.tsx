import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "wouter";
import { Shuffle } from "lucide-react";
import { useState } from "react";
import type { Dentist, Evaluation, Clinic } from "@shared/schema";

const avatarColors = [
  "bg-teal-500", "bg-blue-500", "bg-purple-500", "bg-rose-500",
  "bg-amber-500", "bg-emerald-500", "bg-indigo-500", "bg-orange-500",
];

const rankOrder = ["S", "A", "B", "C", "D"] as const;
const rankColors: Record<string, string> = {
  S: "bg-amber-100 dark:bg-amber-900/30 border-amber-300 dark:border-amber-600",
  A: "bg-blue-100 dark:bg-blue-900/30 border-blue-300 dark:border-blue-600",
  B: "bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-600",
  C: "bg-orange-100 dark:bg-orange-900/30 border-orange-300 dark:border-orange-600",
  D: "bg-red-100 dark:bg-red-900/30 border-red-300 dark:border-red-600",
};

const rankTextColors: Record<string, string> = {
  S: "text-amber-700 dark:text-amber-300",
  A: "text-blue-700 dark:text-blue-300",
  B: "text-green-700 dark:text-green-300",
  C: "text-orange-700 dark:text-orange-300",
  D: "text-red-700 dark:text-red-300",
};

export default function ShuffleFacePage() {
  const [filterClinic, setFilterClinic] = useState<string>("all");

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

  // Map dentist -> latest eval
  const evalMap = new Map<number, Evaluation>();
  evaluations?.forEach(e => {
    const existing = evalMap.get(e.dentistId);
    if (!existing || (e.evaluationDate && existing.evaluationDate && e.evaluationDate > existing.evaluationDate)) {
      evalMap.set(e.dentistId, e);
    }
  });

  // Build clinic rows with rank columns
  const clinicsList = clinics ?? [];
  const filteredClinics = filterClinic === "all" ? clinicsList : clinicsList.filter(c => c.id === Number(filterClinic));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold" data-testid="text-page-title">シャッフルフェイス</h1>
          <p className="text-sm text-muted-foreground mt-1">拠点別 × 評価ランク別に顔写真を配置</p>
        </div>
        <Select value={filterClinic} onValueChange={setFilterClinic}>
          <SelectTrigger className="w-[200px]" data-testid="select-clinic-filter">
            <SelectValue placeholder="拠点を選択" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全拠点</SelectItem>
            {clinicsList.map(c => (
              <SelectItem key={c.id} value={String(c.id)}>
                {c.name.replace("さくら歯科 ", "")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <Skeleton className="h-[400px] w-full" />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full" data-testid="table-shuffle-face">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="text-left p-3 font-semibold text-xs sticky left-0 bg-muted/50 z-10 min-w-[140px]">
                      拠点
                    </th>
                    {rankOrder.map(rank => (
                      <th key={rank} className="text-center p-3 min-w-[120px]">
                        <span className={`text-sm font-bold ${rankTextColors[rank]}`}>{rank}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredClinics.map(clinic => {
                    const clinicDentists = dentists?.filter(d => d.clinicId === clinic.id) ?? [];
                    return (
                      <tr
                        key={clinic.id}
                        className="border-b border-border"
                        data-testid={`row-clinic-${clinic.id}`}
                      >
                        <td className="p-3 sticky left-0 bg-background z-10">
                          <span className="text-xs font-semibold">{clinic.name.replace("さくら歯科 ", "")}</span>
                          <span className="text-[10px] text-muted-foreground ml-1">({clinicDentists.length}名)</span>
                        </td>
                        {rankOrder.map(rank => {
                          const rankDentists = clinicDentists.filter(d => {
                            const ev = evalMap.get(d.id);
                            return ev?.overallRank === rank;
                          });
                          return (
                            <td key={rank} className={`p-3 ${rankColors[rank]} border-l border-border/50`}>
                              <div className="flex flex-wrap gap-2 justify-center min-h-[48px]">
                                {rankDentists.map(d => {
                                  const colorIndex = (d.id - 1) % avatarColors.length;
                                  const ev = evalMap.get(d.id);
                                  return (
                                    <Tooltip key={d.id}>
                                      <TooltipTrigger asChild>
                                        <Link href={`/dentists/${d.id}`}>
                                          <div className="cursor-pointer group text-center" data-testid={`avatar-dentist-${d.id}`}>
                                            <Avatar className={`h-9 w-9 ${avatarColors[colorIndex]} text-white ring-2 ring-white dark:ring-gray-800 group-hover:ring-primary transition-all mx-auto`}>
                                              <AvatarFallback className={`${avatarColors[colorIndex]} text-white text-[10px] font-bold`}>
                                                {d.lastName.charAt(0)}
                                              </AvatarFallback>
                                            </Avatar>
                                            <p className="text-[10px] mt-0.5 font-medium">{d.lastName}</p>
                                          </div>
                                        </Link>
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        <div className="text-xs">
                                          <p className="font-semibold">{d.lastName} {d.firstName}</p>
                                          <p className="text-muted-foreground">{d.position}</p>
                                          {ev && (
                                            <p>総合: {ev.overallScore} (ランク {ev.overallRank})</p>
                                          )}
                                        </div>
                                      </TooltipContent>
                                    </Tooltip>
                                  );
                                })}
                                {rankDentists.length === 0 && (
                                  <span className="text-xs text-muted-foreground/30 self-center">-</span>
                                )}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}

                  {/* Total row */}
                  <tr className="border-t-2 border-primary/30 bg-muted/30 font-semibold">
                    <td className="p-3 sticky left-0 bg-muted/30 z-10">
                      <span className="text-xs text-primary font-bold">合計</span>
                    </td>
                    {rankOrder.map(rank => {
                      const count = dentists?.filter(d => {
                        if (filterClinic !== "all" && d.clinicId !== Number(filterClinic)) return false;
                        const ev = evalMap.get(d.id);
                        return ev?.overallRank === rank;
                      }).length ?? 0;
                      return (
                        <td key={rank} className="text-center p-3 border-l border-border/50">
                          <span className={`text-sm font-bold tabular-nums ${rankTextColors[rank]}`}>{count}名</span>
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
