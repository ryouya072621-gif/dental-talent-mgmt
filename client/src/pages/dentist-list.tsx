import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, MapPin, Briefcase } from "lucide-react";
import type { Dentist, Clinic } from "@shared/schema";

const positionColors: Record<string, string> = {
  "理事長": "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  "院長": "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  "副院長": "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  "勤務医": "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  "研修医": "bg-gray-100 text-gray-800 dark:bg-gray-800/30 dark:text-gray-300",
};

const avatarColors = [
  "bg-teal-500", "bg-blue-500", "bg-purple-500", "bg-rose-500",
  "bg-amber-500", "bg-emerald-500", "bg-indigo-500", "bg-orange-500",
];

export default function DentistList() {
  const [search, setSearch] = useState("");
  const [clinicFilter, setClinicFilter] = useState("all");
  const [positionFilter, setPositionFilter] = useState("all");

  const { data: dentists, isLoading } = useQuery<Dentist[]>({
    queryKey: ["/api/dentists"],
    queryFn: () => apiRequest("GET", "/api/dentists").then(r => r.json()),
  });
  const { data: clinics } = useQuery<Clinic[]>({
    queryKey: ["/api/clinics"],
    queryFn: () => apiRequest("GET", "/api/clinics").then(r => r.json()),
  });

  const clinicMap = new Map(clinics?.map(c => [c.id, c]) ?? []);

  const filtered = dentists?.filter(d => {
    const matchSearch = search === "" ||
      `${d.lastName}${d.firstName}`.includes(search) ||
      `${d.lastNameKana}${d.firstNameKana}`.includes(search) ||
      d.employeeId.toLowerCase().includes(search.toLowerCase());
    const matchClinic = clinicFilter === "all" || d.clinicId === Number(clinicFilter);
    const matchPosition = positionFilter === "all" || d.position === positionFilter;
    return matchSearch && matchClinic && matchPosition;
  }) ?? [];

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-xl font-bold" data-testid="text-page-title">医師一覧</h1>
        <p className="text-sm text-muted-foreground mt-1">顔写真付き一覧で歯科医師を把握</p>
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
          <SelectTrigger className="w-[200px]" data-testid="select-clinic-filter">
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
          <SelectTrigger className="w-[160px]" data-testid="select-position-filter">
            <Briefcase className="h-4 w-4 mr-2 text-muted-foreground" />
            <SelectValue placeholder="役職" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全役職</SelectItem>
            {["理事長", "院長", "副院長", "勤務医", "研修医"].map(p => (
              <SelectItem key={p} value={p}>{p}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Results count */}
      <div className="text-sm text-muted-foreground">
        {!isLoading && <span>{filtered.length}名の医師が該当</span>}
      </div>

      {/* Card Grid (Kaonavi-style face photo grid) */}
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
            return (
              <Link key={dentist.id} href={`/dentists/${dentist.id}`}>
                <Card
                  className="cursor-pointer hover:border-primary/50 transition-colors"
                  data-testid={`card-dentist-${dentist.id}`}
                >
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
                    {dentist.position && (
                      <Badge
                        variant="secondary"
                        className={`text-xs ${positionColors[dentist.position] || ""}`}
                      >
                        {dentist.position}
                      </Badge>
                    )}
                    {clinic && (
                      <p className="text-xs text-muted-foreground truncate max-w-full">
                        {clinic.name.replace("さくら歯科 ", "")}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
