import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Dentist, Clinic, Assignment } from "@shared/schema";

const shiftColors: Record<string, string> = {
  "午前": "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  "午後": "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  "終日": "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  "休み": "bg-gray-100 text-gray-500 dark:bg-gray-800/30 dark:text-gray-400",
};

const avatarColors = [
  "bg-teal-500", "bg-blue-500", "bg-purple-500", "bg-rose-500",
  "bg-amber-500", "bg-emerald-500", "bg-indigo-500", "bg-orange-500",
];

function getWeekDates(baseDate: Date): string[] {
  const dates: string[] = [];
  const monday = new Date(baseDate);
  const day = monday.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  monday.setDate(monday.getDate() + diff);
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    dates.push(d.toISOString().split("T")[0]);
  }
  return dates;
}

const dayNames = ["月", "火", "水", "木", "金", "土", "日"];

export default function AssignmentsPage() {
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedDentist, setSelectedDentist] = useState("");
  const [selectedClinic, setSelectedClinic] = useState("");
  const [selectedShift, setSelectedShift] = useState("");
  const { toast } = useToast();

  const weekDates = useMemo(() => getWeekDates(currentWeek), [currentWeek]);

  const { data: dentists } = useQuery<Dentist[]>({
    queryKey: ["/api/dentists"],
    queryFn: () => apiRequest("GET", "/api/dentists").then(r => r.json()),
  });

  const { data: clinics } = useQuery<Clinic[]>({
    queryKey: ["/api/clinics"],
    queryFn: () => apiRequest("GET", "/api/clinics").then(r => r.json()),
  });

  // Fetch assignments for entire week
  const { data: weekAssignments, isLoading } = useQuery<Assignment[]>({
    queryKey: ["/api/assignments-week", weekDates[0], weekDates[6]],
    queryFn: async () => {
      const results: Assignment[] = [];
      await Promise.all(
        weekDates.map(async (date) => {
          const res = await apiRequest("GET", `/api/assignments?date=${date}`);
          const data = await res.json();
          results.push(...data);
        })
      );
      return results;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: { dentistId: number; clinicId: number; date: string; shiftType: string }) => {
      const res = await apiRequest("POST", "/api/assignments", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/assignments-week"] });
      setDialogOpen(false);
      setSelectedDate("");
      setSelectedDentist("");
      setSelectedClinic("");
      setSelectedShift("");
      toast({ title: "配置を登録しました" });
    },
  });

  const clinicMap = new Map(clinics?.map(c => [c.id, c]) ?? []);
  const dentistMap = new Map(dentists?.map(d => [d.id, d]) ?? []);

  const navigateWeek = (direction: number) => {
    const next = new Date(currentWeek);
    next.setDate(next.getDate() + direction * 7);
    setCurrentWeek(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" data-testid="text-page-title">配置管理</h1>
          <p className="text-sm text-muted-foreground mt-1">拠点間の歯科医師配置を管理</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2" data-testid="button-add-assignment">
              <Plus className="h-4 w-4" />
              配置追加
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>配置を追加</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">日付</label>
                <input
                  type="date"
                  className="w-full px-3 py-2 border border-border rounded-md bg-background text-sm"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  data-testid="input-assignment-date"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">医師</label>
                <Select value={selectedDentist} onValueChange={setSelectedDentist}>
                  <SelectTrigger data-testid="select-assignment-dentist">
                    <SelectValue placeholder="医師を選択" />
                  </SelectTrigger>
                  <SelectContent>
                    {dentists?.map(d => (
                      <SelectItem key={d.id} value={String(d.id)}>{d.lastName} {d.firstName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">拠点</label>
                <Select value={selectedClinic} onValueChange={setSelectedClinic}>
                  <SelectTrigger data-testid="select-assignment-clinic">
                    <SelectValue placeholder="拠点を選択" />
                  </SelectTrigger>
                  <SelectContent>
                    {clinics?.map(c => (
                      <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">シフト</label>
                <Select value={selectedShift} onValueChange={setSelectedShift}>
                  <SelectTrigger data-testid="select-assignment-shift">
                    <SelectValue placeholder="シフトを選択" />
                  </SelectTrigger>
                  <SelectContent>
                    {["午前", "午後", "終日", "休み"].map(s => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                className="w-full"
                disabled={!selectedDate || !selectedDentist || !selectedClinic || !selectedShift || createMutation.isPending}
                onClick={() => {
                  createMutation.mutate({
                    dentistId: Number(selectedDentist),
                    clinicId: Number(selectedClinic),
                    date: selectedDate,
                    shiftType: selectedShift,
                  });
                }}
                data-testid="button-save-assignment"
              >
                {createMutation.isPending ? "登録中..." : "登録する"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Week Navigation */}
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" onClick={() => navigateWeek(-1)} data-testid="button-prev-week">
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm font-medium tabular-nums">
          {weekDates[0]} ~ {weekDates[6]}
        </span>
        <Button variant="outline" size="icon" onClick={() => navigateWeek(1)} data-testid="button-next-week">
          <ChevronRight className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setCurrentWeek(new Date())}>
          今週
        </Button>
      </div>

      {/* Week View */}
      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="overflow-x-auto">
          <div className="min-w-[700px]">
            <div className="grid grid-cols-7 gap-2">
              {weekDates.map((date, idx) => {
                const dayAssignments = weekAssignments?.filter(a => a.date === date) ?? [];
                const isWeekend = idx >= 5;
                const isToday = date === new Date().toISOString().split("T")[0];
                return (
                  <Card key={date} className={`${isToday ? "border-primary" : ""} ${isWeekend ? "bg-muted/30" : ""}`}>
                    <CardHeader className="p-2 pb-1">
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-medium ${isWeekend ? "text-muted-foreground" : ""}`}>
                          {dayNames[idx]}
                        </span>
                        <span className={`text-xs tabular-nums ${isToday ? "text-primary font-bold" : "text-muted-foreground"}`}>
                          {date.split("-")[2]}
                        </span>
                      </div>
                    </CardHeader>
                    <CardContent className="p-2 pt-0 space-y-1.5">
                      {dayAssignments.length === 0 ? (
                        <p className="text-xs text-muted-foreground text-center py-2">-</p>
                      ) : (
                        dayAssignments.map(a => {
                          const d = dentistMap.get(a.dentistId);
                          const c = clinicMap.get(a.clinicId);
                          if (!d) return null;
                          const colorIndex = (d.id - 1) % avatarColors.length;
                          return (
                            <div key={a.id} className="flex items-center gap-1.5 py-1">
                              <Avatar className={`h-5 w-5 ${avatarColors[colorIndex]} text-white shrink-0`}>
                                <AvatarFallback className={`${avatarColors[colorIndex]} text-white text-[10px] font-bold`}>
                                  {d.lastName.charAt(0)}
                                </AvatarFallback>
                              </Avatar>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-medium truncate">{d.lastName}</p>
                                <div className="flex items-center gap-1">
                                  <Badge variant="secondary" className={`text-[10px] px-1 py-0 ${shiftColors[a.shiftType] || ""}`}>
                                    {a.shiftType}
                                  </Badge>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
