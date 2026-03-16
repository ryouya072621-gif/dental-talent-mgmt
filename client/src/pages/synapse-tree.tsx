import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "wouter";
import { Network, ChevronDown, ChevronRight, AlignVerticalSpaceAround, AlignHorizontalSpaceAround, Download, StickyNote } from "lucide-react";
import { useState, useMemo } from "react";
import type { Dentist, Clinic, Team, Evaluation } from "@shared/schema";
import { avatarColors, positionColors, labelOptions } from "@/lib/constants";

export default function SynapseTreePage() {
  const [orientation, setOrientation] = useState<"vertical" | "horizontal">("vertical");
  const [labelType, setLabelType] = useState("name");
  const [expandedTeams, setExpandedTeams] = useState<Set<number>>(new Set([1, 2]));
  const [expandedClinics, setExpandedClinics] = useState<Set<number>>(new Set([1, 2, 3, 4, 5]));
  const [memos, setMemos] = useState<Record<string, string>>({});
  const [showMemo, setShowMemo] = useState<string | null>(null);

  const { data: teams } = useQuery<Team[]>({
    queryKey: ["/api/teams"],
    queryFn: () => apiRequest("GET", "/api/teams").then(r => r.json()),
  });
  const { data: clinics } = useQuery<Clinic[]>({
    queryKey: ["/api/clinics"],
    queryFn: () => apiRequest("GET", "/api/clinics").then(r => r.json()),
  });
  const { data: dentists, isLoading } = useQuery<Dentist[]>({
    queryKey: ["/api/dentists"],
    queryFn: () => apiRequest("GET", "/api/dentists").then(r => r.json()),
  });
  const { data: evaluations } = useQuery<Evaluation[]>({
    queryKey: ["/api/evaluations"],
    queryFn: () => apiRequest("GET", "/api/evaluations").then(r => r.json()),
  });

  const evalMap = useMemo(() => {
    const map = new Map<number, Evaluation>();
    evaluations?.forEach(e => {
      const existing = map.get(e.dentistId);
      if (!existing || (e.evaluationDate && existing.evaluationDate && e.evaluationDate > existing.evaluationDate)) {
        map.set(e.dentistId, e);
      }
    });
    return map;
  }, [evaluations]);

  const toggleTeam = (id: number) => {
    setExpandedTeams(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleClinic = (id: number) => {
    setExpandedClinics(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const getLabelText = (d: Dentist) => {
    switch (labelType) {
      case "position": return d.position ?? "";
      case "score": { const ev = evalMap.get(d.id); return ev ? `${ev.overallRank ?? "-"}` : "-"; }
      case "clinic": { const c = clinics?.find(c => c.id === d.clinicId); return c?.name?.replace("さくら歯科 ", "") ?? ""; }
      case "employeeId": return d.employeeId;
      default: return d.lastName;
    }
  };

  const teamsList = teams ?? [];
  const clinicsList = clinics ?? [];
  const totalDentists = dentists?.length ?? 0;

  const isHorizontal = orientation === "horizontal";
  const containerClass = isHorizontal ? "flex flex-row gap-6 items-start" : "flex flex-col gap-4";
  const childContainerClass = isHorizontal ? "flex flex-row gap-4 items-start" : "flex flex-col gap-3 ml-6";

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold" data-testid="text-page-title">組織図</h1>
          <p className="text-sm text-muted-foreground mt-1">法人 → チーム → 分院の組織構造を可視化</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setOrientation(o => o === "vertical" ? "horizontal" : "vertical")}
          >
            {isHorizontal ? <AlignVerticalSpaceAround className="h-4 w-4 mr-1" /> : <AlignHorizontalSpaceAround className="h-4 w-4 mr-1" />}
            {isHorizontal ? "垂直" : "水平"}表示
          </Button>
          <Select value={labelType} onValueChange={setLabelType}>
            <SelectTrigger className="w-[120px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {labelOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-[500px] w-full" />
      ) : (
        <div className="overflow-auto p-4" id="synapse-tree-container">
          {/* Root: Corporation */}
          <div className={containerClass}>
            <Card className="border-2 border-primary/50 bg-primary/5 min-w-[200px]">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Network className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm font-bold">さくら歯科グループ</p>
                    <p className="text-xs text-muted-foreground">{totalDentists}名</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Teams */}
            <div className={isHorizontal ? "flex flex-row gap-4" : "flex flex-col gap-3 ml-6"}>
              {teamsList.map(team => {
                const teamClinics = clinicsList.filter(c => c.teamId === team.id);
                const teamDentists = dentists?.filter(d => teamClinics.some(c => c.id === d.clinicId)) ?? [];
                const isExpanded = expandedTeams.has(team.id);
                const memoKey = `team-${team.id}`;

                return (
                  <div key={team.id} className={isHorizontal ? "" : ""}>
                    {/* Connector line */}
                    {!isHorizontal && (
                      <div className="flex items-center gap-1 mb-1">
                        <div className="w-4 h-px bg-border" />
                        <div className="w-px h-4 bg-border" />
                      </div>
                    )}
                    <Card className="border-blue-300 dark:border-blue-600 bg-blue-50/50 dark:bg-blue-900/10 min-w-[180px]">
                      <CardContent className="p-3">
                        <div className="flex items-center gap-2">
                          <button onClick={() => toggleTeam(team.id)} className="text-muted-foreground hover:text-foreground">
                            {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                          </button>
                          <div className="flex-1">
                            <p className="text-sm font-semibold">{team.name}</p>
                            <p className="text-xs text-muted-foreground">{teamDentists.length}名 / {teamClinics.length}拠点</p>
                          </div>
                          <button
                            onClick={() => setShowMemo(showMemo === memoKey ? null : memoKey)}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <StickyNote className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {showMemo === memoKey && (
                          <Textarea
                            className="mt-2 text-xs h-16"
                            placeholder="メモを入力..."
                            value={memos[memoKey] ?? team.notes ?? ""}
                            onChange={e => setMemos(prev => ({ ...prev, [memoKey]: e.target.value }))}
                          />
                        )}
                      </CardContent>
                    </Card>

                    {/* Clinics under team */}
                    {isExpanded && (
                      <div className={childContainerClass}>
                        {teamClinics.map(clinic => {
                          const clinicDentists = dentists?.filter(d => d.clinicId === clinic.id) ?? [];
                          const isClinicExpanded = expandedClinics.has(clinic.id);
                          const clinicMemoKey = `clinic-${clinic.id}`;
                          const director = clinicDentists.find(d => d.position === "院長");

                          return (
                            <div key={clinic.id}>
                              {!isHorizontal && (
                                <div className="flex items-center gap-1 mb-1">
                                  <div className="w-4 h-px bg-border" />
                                </div>
                              )}
                              <Card className="min-w-[200px]">
                                <CardContent className="p-3">
                                  <div className="flex items-center gap-2">
                                    <button onClick={() => toggleClinic(clinic.id)} className="text-muted-foreground hover:text-foreground">
                                      {isClinicExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                    </button>
                                    <div className="flex-1">
                                      <p className="text-xs font-semibold">{clinic.name.replace("さくら歯科 ", "")}</p>
                                      <p className="text-[10px] text-muted-foreground">{clinicDentists.length}名</p>
                                    </div>
                                    {director && (
                                      <Tooltip>
                                        <TooltipTrigger>
                                          <Badge variant="outline" className="text-[10px]">{director.lastName}</Badge>
                                        </TooltipTrigger>
                                        <TooltipContent>院長: {director.lastName} {director.firstName}</TooltipContent>
                                      </Tooltip>
                                    )}
                                    <button
                                      onClick={() => setShowMemo(showMemo === clinicMemoKey ? null : clinicMemoKey)}
                                      className="text-muted-foreground hover:text-foreground"
                                    >
                                      <StickyNote className="h-3 w-3" />
                                    </button>
                                  </div>
                                  {showMemo === clinicMemoKey && (
                                    <Textarea
                                      className="mt-2 text-xs h-16"
                                      placeholder="メモを入力..."
                                      value={memos[clinicMemoKey] ?? ""}
                                      onChange={e => setMemos(prev => ({ ...prev, [clinicMemoKey]: e.target.value }))}
                                    />
                                  )}
                                  {isClinicExpanded && (
                                    <div className="mt-3 flex flex-wrap gap-2">
                                      {clinicDentists.map(d => {
                                        const colorIndex = (d.id - 1) % avatarColors.length;
                                        return (
                                          <Tooltip key={d.id}>
                                            <TooltipTrigger asChild>
                                              <Link href={`/dentists/${d.id}`}>
                                                <div className="cursor-pointer group text-center">
                                                  <Avatar className={`h-8 w-8 ${avatarColors[colorIndex]} text-white ring-2 ring-white dark:ring-gray-800 group-hover:ring-primary transition-all mx-auto`}>
                                                    <AvatarFallback className={`${avatarColors[colorIndex]} text-white text-[10px] font-bold`}>
                                                      {d.lastName.charAt(0)}
                                                    </AvatarFallback>
                                                  </Avatar>
                                                  <p className="text-[9px] mt-0.5 font-medium">{getLabelText(d)}</p>
                                                </div>
                                              </Link>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                              <div className="text-xs">
                                                <p className="font-semibold">{d.lastName} {d.firstName}</p>
                                                <p className="text-muted-foreground">{d.position} / {d.employmentType}</p>
                                                {evalMap.get(d.id) && (
                                                  <p>評価: {evalMap.get(d.id)!.overallRank} ({evalMap.get(d.id)!.overallScore})</p>
                                                )}
                                              </div>
                                            </TooltipContent>
                                          </Tooltip>
                                        );
                                      })}
                                    </div>
                                  )}
                                </CardContent>
                              </Card>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
