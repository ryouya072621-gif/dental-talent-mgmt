import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { Shuffle, Download, Eye, EyeOff, Sparkles } from "lucide-react";
import { useState, useMemo } from "react";
import type { Dentist, Evaluation, Clinic } from "@shared/schema";
import { avatarColors, rankOrder, rankBgColors, rankTextColors, shuffleFaceAxisOptions, labelOptions, positions, employmentTypes, specialties } from "@/lib/constants";
import { exportShuffleFaceExcel } from "@/lib/export-utils";

type AxisType = "clinic" | "position" | "rank" | "specialty" | "employmentType";

function getAxisValues(axis: AxisType, clinics: Clinic[], dentists: Dentist[], evalMap: Map<number, Evaluation>): string[] {
  switch (axis) {
    case "clinic": return clinics.map(c => c.name.replace("さくら歯科 ", ""));
    case "position": return [...positions];
    case "rank": return [...rankOrder];
    case "specialty": {
      const all = new Set<string>();
      dentists.forEach(d => (d.specialties ?? []).forEach(s => all.add(s)));
      return Array.from(all).sort();
    }
    case "employmentType": return [...employmentTypes];
  }
}

function getDentistAxisValue(d: Dentist, axis: AxisType, clinics: Clinic[], evalMap: Map<number, Evaluation>): string[] {
  switch (axis) {
    case "clinic": {
      const c = clinics.find(c => c.id === d.clinicId);
      return c ? [c.name.replace("さくら歯科 ", "")] : ["不明"];
    }
    case "position": return [d.position ?? "不明"];
    case "rank": {
      const ev = evalMap.get(d.id);
      return ev?.overallRank ? [ev.overallRank] : ["未評価"];
    }
    case "specialty": return (d.specialties ?? []).length > 0 ? d.specialties! : ["なし"];
    case "employmentType": return [d.employmentType ?? "不明"];
  }
}

function getLabelText(d: Dentist, label: string, clinics: Clinic[], evalMap: Map<number, Evaluation>): string {
  switch (label) {
    case "name": return d.lastName;
    case "position": return d.position ?? "";
    case "score": { const ev = evalMap.get(d.id); return ev ? `${ev.overallScore ?? "-"}` : "-"; }
    case "clinic": { const c = clinics.find(c => c.id === d.clinicId); return c?.name.replace("さくら歯科 ", "") ?? ""; }
    case "employeeId": return d.employeeId;
    default: return d.lastName;
  }
}

export default function ShuffleFacePage() {
  const [verticalAxis, setVerticalAxis] = useState<AxisType>("clinic");
  const [horizontalAxis, setHorizontalAxis] = useState<AxisType>("rank");
  const [labelType, setLabelType] = useState("name");
  const [hideEmpty, setHideEmpty] = useState(false);
  const [highlightRank, setHighlightRank] = useState<string>("none");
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
  const clinicsList = clinics ?? [];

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

  const filteredDentists = useMemo(() => {
    if (!dentists) return [];
    if (filterClinic === "all") return dentists;
    return dentists.filter(d => d.clinicId === Number(filterClinic));
  }, [dentists, filterClinic]);

  const rowValues = useMemo(() => {
    const vals = getAxisValues(verticalAxis, clinicsList, filteredDentists, evalMap);
    if (verticalAxis === "rank") return [...vals, "未評価"];
    return vals;
  }, [verticalAxis, clinicsList, filteredDentists, evalMap]);

  const colValues = useMemo(() => {
    const vals = getAxisValues(horizontalAxis, clinicsList, filteredDentists, evalMap);
    if (horizontalAxis === "rank") return [...vals, "未評価"];
    return vals;
  }, [horizontalAxis, clinicsList, filteredDentists, evalMap]);

  const matrix = useMemo(() => {
    const grid: Map<string, Dentist[]> = new Map();
    rowValues.forEach(r => colValues.forEach(c => grid.set(`${r}|${c}`, [])));
    filteredDentists.forEach(d => {
      const rVals = getDentistAxisValue(d, verticalAxis, clinicsList, evalMap);
      const cVals = getDentistAxisValue(d, horizontalAxis, clinicsList, evalMap);
      rVals.forEach(rv => {
        cVals.forEach(cv => {
          const key = `${rv}|${cv}`;
          const arr = grid.get(key);
          if (arr) arr.push(d);
        });
      });
    });
    return grid;
  }, [filteredDentists, rowValues, colValues, verticalAxis, horizontalAxis, clinicsList, evalMap]);

  const visibleRows = hideEmpty
    ? rowValues.filter(r => colValues.some(c => (matrix.get(`${r}|${c}`) ?? []).length > 0))
    : rowValues;
  const visibleCols = hideEmpty
    ? colValues.filter(c => rowValues.some(r => (matrix.get(`${r}|${c}`) ?? []).length > 0))
    : colValues;

  const handleExport = () => {
    const exportData = visibleRows.flatMap(r =>
      visibleCols.map(c => ({
        rowLabel: r,
        colLabel: c,
        dentists: (matrix.get(`${r}|${c}`) ?? []).map(d => ({
          name: `${d.lastName} ${d.firstName}`,
          position: d.position ?? "",
        })),
      }))
    );
    exportShuffleFaceExcel(exportData, visibleRows, visibleCols);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold" data-testid="text-page-title">シャッフルフェイス</h1>
          <p className="text-sm text-muted-foreground mt-1">自由な軸で人材をマトリクス分析</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExport}>
          <Download className="h-4 w-4 mr-1" /> Excel出力
        </Button>
      </div>

      {/* Controls */}
      <Card>
        <CardContent className="p-4 flex flex-wrap gap-3 items-end">
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">縦軸</label>
            <Select value={verticalAxis} onValueChange={v => setVerticalAxis(v as AxisType)}>
              <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {shuffleFaceAxisOptions.map(o => (
                  <SelectItem key={o.value} value={o.value} disabled={o.value === horizontalAxis}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">横軸</label>
            <Select value={horizontalAxis} onValueChange={v => setHorizontalAxis(v as AxisType)}>
              <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {shuffleFaceAxisOptions.map(o => (
                  <SelectItem key={o.value} value={o.value} disabled={o.value === verticalAxis}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">ラベル</label>
            <Select value={labelType} onValueChange={setLabelType}>
              <SelectTrigger className="w-[120px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {labelOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">拠点絞込</label>
            <Select value={filterClinic} onValueChange={setFilterClinic}>
              <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全拠点</SelectItem>
                {clinicsList.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name.replace("さくら歯科 ", "")}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">ハイライト</label>
            <Select value={highlightRank} onValueChange={setHighlightRank}>
              <SelectTrigger className="w-[120px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">なし</SelectItem>
                {rankOrder.map(r => <SelectItem key={r} value={r}>{r}ランク</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2 pb-1">
            <Checkbox id="hide-empty" checked={hideEmpty} onCheckedChange={v => setHideEmpty(v === true)} />
            <label htmlFor="hide-empty" className="text-xs text-muted-foreground cursor-pointer">0人軸非表示</label>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <Skeleton className="h-[400px] w-full" />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full" data-testid="table-shuffle-face">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="text-left p-3 font-semibold text-xs sticky left-0 bg-muted/50 z-10 min-w-[120px]">
                      {shuffleFaceAxisOptions.find(o => o.value === verticalAxis)?.label}
                    </th>
                    {visibleCols.map(col => (
                      <th key={col} className="text-center p-3 min-w-[100px]">
                        <span className={`text-xs font-bold ${horizontalAxis === "rank" && rankTextColors[col] ? rankTextColors[col] : ""}`}>{col}</span>
                      </th>
                    ))}
                    <th className="text-center p-3 min-w-[60px] bg-muted/30">
                      <span className="text-xs font-bold text-primary">合計</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map(row => {
                    const rowTotal = visibleCols.reduce((sum, col) => sum + (matrix.get(`${row}|${col}`) ?? []).length, 0);
                    return (
                      <tr key={row} className="border-b border-border">
                        <td className="p-3 sticky left-0 bg-background z-10">
                          <span className="text-xs font-semibold">{row}</span>
                          <span className="text-[10px] text-muted-foreground ml-1">({rowTotal})</span>
                        </td>
                        {visibleCols.map(col => {
                          const cellDentists = matrix.get(`${row}|${col}`) ?? [];
                          const bgClass = horizontalAxis === "rank" && rankBgColors[col] ? rankBgColors[col] : "";
                          return (
                            <td key={col} className={`p-2 border-l border-border/50 ${bgClass}`}>
                              <div className="flex flex-wrap gap-1.5 justify-center min-h-[40px]">
                                {cellDentists.map(d => {
                                  const colorIndex = (d.id - 1) % avatarColors.length;
                                  const isHighlighted = highlightRank !== "none" && evalMap.get(d.id)?.overallRank === highlightRank;
                                  return (
                                    <Tooltip key={d.id}>
                                      <TooltipTrigger asChild>
                                        <Link href={`/dentists/${d.id}`}>
                                          <div className={`cursor-pointer group text-center ${isHighlighted ? "ring-2 ring-yellow-400 rounded-lg p-0.5 bg-yellow-50 dark:bg-yellow-900/20" : ""}`}>
                                            <Avatar className={`h-8 w-8 ${avatarColors[colorIndex]} text-white ring-2 ring-white dark:ring-gray-800 group-hover:ring-primary transition-all mx-auto`}>
                                              <AvatarFallback className={`${avatarColors[colorIndex]} text-white text-[10px] font-bold`}>
                                                {d.lastName.charAt(0)}
                                              </AvatarFallback>
                                            </Avatar>
                                            <p className="text-[9px] mt-0.5 font-medium truncate max-w-[48px]">
                                              {getLabelText(d, labelType, clinicsList, evalMap)}
                                            </p>
                                          </div>
                                        </Link>
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        <div className="text-xs">
                                          <p className="font-semibold">{d.lastName} {d.firstName}</p>
                                          <p className="text-muted-foreground">{d.position} / {d.employmentType}</p>
                                          <p className="text-muted-foreground">{clinicsList.find(c => c.id === d.clinicId)?.name.replace("さくら歯科 ", "")}</p>
                                          {evalMap.get(d.id) && (
                                            <p>総合: {evalMap.get(d.id)!.overallScore} (ランク {evalMap.get(d.id)!.overallRank})</p>
                                          )}
                                        </div>
                                      </TooltipContent>
                                    </Tooltip>
                                  );
                                })}
                                {cellDentists.length === 0 && (
                                  <span className="text-xs text-muted-foreground/30 self-center">-</span>
                                )}
                              </div>
                            </td>
                          );
                        })}
                        <td className="text-center p-3 border-l border-border/50 bg-muted/30">
                          <span className="text-xs font-bold tabular-nums text-primary">{rowTotal}</span>
                        </td>
                      </tr>
                    );
                  })}
                  {/* Total row */}
                  <tr className="border-t-2 border-primary/30 bg-muted/30 font-semibold">
                    <td className="p-3 sticky left-0 bg-muted/30 z-10">
                      <span className="text-xs text-primary font-bold">合計</span>
                    </td>
                    {visibleCols.map(col => {
                      const colTotal = visibleRows.reduce((sum, row) => sum + (matrix.get(`${row}|${col}`) ?? []).length, 0);
                      return (
                        <td key={col} className="text-center p-3 border-l border-border/50">
                          <span className={`text-xs font-bold tabular-nums ${horizontalAxis === "rank" && rankTextColors[col] ? rankTextColors[col] : "text-primary"}`}>{colTotal}</span>
                        </td>
                      );
                    })}
                    <td className="text-center p-3 border-l border-border/50 bg-muted/50">
                      <span className="text-xs font-bold tabular-nums text-primary">{filteredDentists.length}</span>
                    </td>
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
