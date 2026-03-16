import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Search, MapPin, Briefcase, Download, UserPlus, Users } from "lucide-react";
import type { Dentist, Clinic, Team, Evaluation, PickupList } from "@shared/schema";
import { avatarColors, positionColors, rankColors, positions, specialties, employmentTypes } from "@/lib/constants";
import { generateStaffListExcel } from "@/lib/export-utils";

export default function DentistList() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [clinicFilter, setClinicFilter] = useState("all");
  const [positionFilter, setPositionFilter] = useState("all");
  const [rankFilter, setRankFilter] = useState("all");
  const [employmentFilter, setEmploymentFilter] = useState("all");
  const [teamFilter, setTeamFilter] = useState("all");
  const [specialtyFilter, setSpecialtyFilter] = useState("all");
  const [pickupDialogOpen, setPickupDialogOpen] = useState(false);
  const [selectedDentists, setSelectedDentists] = useState<Set<number>>(new Set());

  const { data: dentists, isLoading } = useQuery<Dentist[]>({
    queryKey: ["/api/dentists"],
    queryFn: () => apiRequest("GET", "/api/dentists").then(r => r.json()),
  });
  const { data: clinics } = useQuery<Clinic[]>({
    queryKey: ["/api/clinics"],
    queryFn: () => apiRequest("GET", "/api/clinics").then(r => r.json()),
  });
  const { data: teams } = useQuery<Team[]>({
    queryKey: ["/api/teams"],
    queryFn: () => apiRequest("GET", "/api/teams").then(r => r.json()),
  });
  const { data: evaluations } = useQuery<Evaluation[]>({
    queryKey: ["/api/evaluations"],
    queryFn: () => apiRequest("GET", "/api/evaluations").then(r => r.json()),
  });
  const { data: allSkills } = useQuery({
    queryKey: ["/api/skills"],
    queryFn: () => apiRequest("GET", "/api/skills").then(r => r.json()),
  });
  const { data: pickupLists } = useQuery<PickupList[]>({
    queryKey: ["/api/pickup-lists"],
    queryFn: () => apiRequest("GET", "/api/pickup-lists").then(r => r.json()),
  });

  const addToPickupMutation = useMutation({
    mutationFn: (data: { listId: number; dentistId: number }) =>
      apiRequest("POST", "/api/pickup-list-members", data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/pickup-lists"] }),
  });

  const clinicMap = new Map(clinics?.map(c => [c.id, c]) ?? []);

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

  const clinicTeamMap = useMemo(() => {
    const map = new Map<number, number>();
    clinics?.forEach(c => { if (c.teamId) map.set(c.id, c.teamId); });
    return map;
  }, [clinics]);

  const filtered = dentists?.filter(d => {
    const matchSearch = search === "" ||
      `${d.lastName}${d.firstName}`.includes(search) ||
      `${d.lastNameKana}${d.firstNameKana}`.includes(search) ||
      d.employeeId.toLowerCase().includes(search.toLowerCase());
    const matchClinic = clinicFilter === "all" || d.clinicId === Number(clinicFilter);
    const matchPosition = positionFilter === "all" || d.position === positionFilter;
    const matchRank = rankFilter === "all" || evalMap.get(d.id)?.overallRank === rankFilter;
    const matchEmployment = employmentFilter === "all" || d.employmentType === employmentFilter;
    const matchTeam = teamFilter === "all" || clinicTeamMap.get(d.clinicId ?? 0) === Number(teamFilter);
    const matchSpecialty = specialtyFilter === "all" || (d.specialties ?? []).includes(specialtyFilter);
    return matchSearch && matchClinic && matchPosition && matchRank && matchEmployment && matchTeam && matchSpecialty;
  }) ?? [];

  const toggleSelect = (id: number) => {
    setSelectedDentists(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleExcelExport = () => {
    if (!dentists || !clinics || !evaluations) return;
    generateStaffListExcel(filtered, clinics, evaluations, allSkills ?? []);
  };

  const handleAddToPickup = (listId: number) => {
    selectedDentists.forEach(dentistId => {
      addToPickupMutation.mutate({ listId, dentistId });
    });
    setSelectedDentists(new Set());
    setPickupDialogOpen(false);
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" data-testid="text-page-title">医師一覧</h1>
          <p className="text-sm text-muted-foreground mt-1">顔写真付き一覧で歯科医師を把握</p>
        </div>
        <div className="flex gap-2">
          {selectedDentists.size > 0 && (
            <Dialog open={pickupDialogOpen} onOpenChange={setPickupDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <UserPlus className="h-4 w-4 mr-1" />
                  ピックアップに追加 ({selectedDentists.size})
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>ピックアップリストに追加</DialogTitle>
                </DialogHeader>
                <div className="space-y-2">
                  {pickupLists?.map(list => (
                    <Button
                      key={list.id}
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => handleAddToPickup(list.id)}
                    >
                      <Users className="h-4 w-4 mr-2" />
                      {list.name}
                    </Button>
                  ))}
                  {(!pickupLists || pickupLists.length === 0) && (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      ピックアップリストがありません。先にリストを作成してください。
                    </p>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          )}
          <Button variant="outline" size="sm" onClick={handleExcelExport}>
            <Download className="h-4 w-4 mr-1" />
            Excel出力
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="名前・社員番号で検索..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-search"
          />
        </div>
        <Select value={clinicFilter} onValueChange={setClinicFilter}>
          <SelectTrigger className="w-[180px]" data-testid="select-clinic-filter">
            <MapPin className="h-4 w-4 mr-2 text-muted-foreground" />
            <SelectValue placeholder="拠点" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全拠点</SelectItem>
            {clinics?.map(c => (
              <SelectItem key={c.id} value={String(c.id)}>{c.name.replace("さくら歯科 ", "")}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={positionFilter} onValueChange={setPositionFilter}>
          <SelectTrigger className="w-[140px]" data-testid="select-position-filter">
            <Briefcase className="h-4 w-4 mr-2 text-muted-foreground" />
            <SelectValue placeholder="役職" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全役職</SelectItem>
            {positions.map(p => (
              <SelectItem key={p} value={p}>{p}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={teamFilter} onValueChange={setTeamFilter}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="チーム" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全チーム</SelectItem>
            {teams?.map(t => (
              <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={rankFilter} onValueChange={setRankFilter}>
          <SelectTrigger className="w-[130px]">
            <SelectValue placeholder="評価ランク" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全ランク</SelectItem>
            {["S", "A", "B", "C", "D"].map(r => (
              <SelectItem key={r} value={r}>{r}ランク</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={employmentFilter} onValueChange={setEmploymentFilter}>
          <SelectTrigger className="w-[130px]">
            <SelectValue placeholder="勤務形態" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全形態</SelectItem>
            {employmentTypes.map(t => (
              <SelectItem key={t} value={t}>{t}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={specialtyFilter} onValueChange={setSpecialtyFilter}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="専門分野" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全分野</SelectItem>
            {specialties.map(s => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Results count */}
      <div className="text-sm text-muted-foreground">
        {!isLoading && <span>{filtered.length}名の医師が該当</span>}
      </div>

      {/* Card Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <Card key={i}><CardContent className="p-4"><Skeleton className="h-32 w-full" /></CardContent></Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filtered.map((dentist) => {
            const clinic = clinicMap.get(dentist.clinicId ?? 0);
            const colorIndex = (dentist.id - 1) % avatarColors.length;
            const ev = evalMap.get(dentist.id);
            const isSelected = selectedDentists.has(dentist.id);
            return (
              <Card
                key={dentist.id}
                className={`cursor-pointer transition-colors ${isSelected ? "border-primary ring-2 ring-primary/30" : "hover:border-primary/50"}`}
                data-testid={`card-dentist-${dentist.id}`}
                onClick={(e) => {
                  if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    toggleSelect(dentist.id);
                  }
                }}
              >
                <Link href={`/dentists/${dentist.id}`}>
                  <CardContent className="p-4 flex flex-col items-center text-center gap-3">
                    <Avatar className={`h-16 w-16 ${avatarColors[colorIndex]} text-white`}>
                      <AvatarFallback className={`${avatarColors[colorIndex]} text-white text-lg font-bold`}>
                        {dentist.lastName.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold">{dentist.lastName} {dentist.firstName}</p>
                      <p className="text-xs text-muted-foreground">{dentist.employeeId}</p>
                    </div>
                    <div className="flex flex-wrap justify-center gap-1">
                      {dentist.position && (
                        <Badge
                          variant="secondary"
                          className={`text-xs ${positionColors[dentist.position] || ""}`}
                        >
                          {dentist.position}
                        </Badge>
                      )}
                      {ev?.overallRank && (
                        <Badge className={`text-xs font-bold ${rankColors[ev.overallRank] || ""}`}>
                          {ev.overallRank}
                        </Badge>
                      )}
                    </div>
                    {clinic && (
                      <p className="text-xs text-muted-foreground truncate max-w-full">
                        {clinic.name.replace("さくら歯科 ", "")}
                      </p>
                    )}
                  </CardContent>
                </Link>
              </Card>
            );
          })}
        </div>
      )}

      {selectedDentists.size > 0 && (
        <p className="text-xs text-muted-foreground text-center">
          Ctrl+クリックで複数選択 / 選択中: {selectedDentists.size}名
        </p>
      )}
    </div>
  );
}
