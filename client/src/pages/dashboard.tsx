import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Building2, GraduationCap, Award } from "lucide-react";
import type { Dentist, Clinic, StudySession, Skill } from "@shared/schema";

export default function Dashboard() {
  const { data: dentists, isLoading: loadingDentists } = useQuery<Dentist[]>({
    queryKey: ["/api/dentists"],
    queryFn: () => apiRequest("GET", "/api/dentists").then(r => r.json()),
  });
  const { data: clinics, isLoading: loadingClinics } = useQuery<Clinic[]>({
    queryKey: ["/api/clinics"],
    queryFn: () => apiRequest("GET", "/api/clinics").then(r => r.json()),
  });
  const { data: sessions, isLoading: loadingSessions } = useQuery<StudySession[]>({
    queryKey: ["/api/study-sessions"],
    queryFn: () => apiRequest("GET", "/api/study-sessions").then(r => r.json()),
  });

  const isLoading = loadingDentists || loadingClinics || loadingSessions;

  const stats = [
    { label: "歯科医師数", value: dentists?.length ?? 0, icon: Users, color: "text-primary" },
    { label: "拠点数", value: clinics?.length ?? 0, icon: Building2, color: "text-chart-3" },
    { label: "勉強会", value: sessions?.length ?? 0, icon: GraduationCap, color: "text-chart-2" },
    { label: "常勤医師", value: dentists?.filter(d => d.employmentType === "常勤").length ?? 0, icon: Award, color: "text-chart-5" },
  ];

  const positionCounts = dentists?.reduce((acc, d) => {
    const pos = d.position || "未設定";
    acc[pos] = (acc[pos] || 0) + 1;
    return acc;
  }, {} as Record<string, number>) ?? {};

  const clinicDentistCounts = clinics?.map(c => ({
    clinic: c,
    count: dentists?.filter(d => d.clinicId === c.id).length ?? 0,
  })) ?? [];

  const upcomingSessions = sessions?.filter(s => s.date >= "2026-03-16").slice(0, 5) ?? [];

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-xl font-bold" data-testid="text-page-title">ダッシュボード</h1>
        <p className="text-sm text-muted-foreground mt-1">歯科医師タレントマネジメントの概要</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label} data-testid={`card-stat-${stat.label}`}>
            <CardContent className="p-4">
              {isLoading ? (
                <Skeleton className="h-16 w-full" />
              ) : (
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg bg-muted ${stat.color}`}>
                    <stat.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold tabular-nums">{stat.value}</p>
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {/* Position breakdown */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">役職別構成</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-6 w-full" />)}
              </div>
            ) : (
              <div className="space-y-2">
                {Object.entries(positionCounts).map(([pos, count]) => (
                  <div key={pos} className="flex items-center justify-between">
                    <span className="text-sm">{pos}</span>
                    <div className="flex items-center gap-2">
                      <div className="h-2 bg-primary/20 rounded-full w-24">
                        <div
                          className="h-2 bg-primary rounded-full transition-all"
                          style={{ width: `${(count / (dentists?.length || 1)) * 100}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium tabular-nums w-6 text-right">{count}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Clinic breakdown */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">拠点別医師数</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-6 w-full" />)}
              </div>
            ) : (
              <div className="space-y-2">
                {clinicDentistCounts.map(({ clinic, count }) => (
                  <div key={clinic.id} className="flex items-center justify-between">
                    <span className="text-sm truncate max-w-[160px]">{clinic.name.replace("さくら歯科 ", "")}</span>
                    <Badge variant="secondary" className="tabular-nums">{count}名</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming study sessions */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">今後の勉強会</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-6 w-full" />)}
              </div>
            ) : upcomingSessions.length === 0 ? (
              <p className="text-sm text-muted-foreground">予定された勉強会はありません</p>
            ) : (
              <div className="space-y-3">
                {upcomingSessions.map(session => (
                  <div key={session.id} className="flex flex-col gap-1">
                    <span className="text-sm font-medium">{session.title}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">{session.date}</span>
                      {session.category && (
                        <Badge variant="outline" className="text-xs">{session.category}</Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
