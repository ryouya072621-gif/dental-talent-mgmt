import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Award, AlertTriangle, ShieldCheck } from "lucide-react";
import type { Dentist, Skill } from "@shared/schema";

export default function SkillsOverview() {
  const { data: dentists, isLoading: loadingDentists } = useQuery<Dentist[]>({
    queryKey: ["/api/dentists"],
    queryFn: () => apiRequest("GET", "/api/dentists").then(r => r.json()),
  });

  // Fetch all skills for all dentists
  const dentistIds = dentists?.map(d => d.id) ?? [];
  const { data: allSkillsData, isLoading: loadingSkills } = useQuery<Record<number, Skill[]>>({
    queryKey: ["/api/all-skills", dentistIds.join(",")],
    queryFn: async () => {
      const result: Record<number, Skill[]> = {};
      await Promise.all(
        dentistIds.map(async (id) => {
          const res = await apiRequest("GET", `/api/dentists/${id}/skills`);
          result[id] = await res.json();
        })
      );
      return result;
    },
    enabled: dentistIds.length > 0,
  });

  const isLoading = loadingDentists || loadingSkills;

  // Aggregate all certifications
  const allCerts: Array<{ dentist: Dentist; skill: Skill }> = [];
  const allQualSkills: Array<{ dentist: Dentist; skill: Skill }> = [];

  if (dentists && allSkillsData) {
    dentists.forEach(d => {
      const skills = allSkillsData[d.id] ?? [];
      skills.forEach(s => {
        if (s.category === "認定") allCerts.push({ dentist: d, skill: s });
        if (s.category === "スキル") allQualSkills.push({ dentist: d, skill: s });
      });
    });
  }

  // Expiring soon (within 1 year)
  const expiringSoon = allCerts.filter(c => {
    if (!c.skill.expiryDate) return false;
    const exp = new Date(c.skill.expiryDate);
    const oneYearFromNow = new Date();
    oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);
    return exp <= oneYearFromNow && exp >= new Date();
  });

  // Specialty distribution
  const specialtyMap: Record<string, number> = {};
  dentists?.forEach(d => {
    d.specialties?.forEach(s => {
      specialtyMap[s] = (specialtyMap[s] || 0) + 1;
    });
  });
  const sortedSpecialties = Object.entries(specialtyMap).sort((a, b) => b[1] - a[1]);

  // Skill level aggregation
  const skillLevelMap: Record<string, { total: number; count: number }> = {};
  allQualSkills.forEach(({ skill }) => {
    if (!skillLevelMap[skill.name]) skillLevelMap[skill.name] = { total: 0, count: 0 };
    skillLevelMap[skill.name].total += skill.level || 0;
    skillLevelMap[skill.name].count += 1;
  });

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-xl font-bold" data-testid="text-page-title">スキル・資格管理</h1>
        <p className="text-sm text-muted-foreground mt-1">全歯科医師のスキル・資格を一覧管理</p>
      </div>

      {isLoading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-48" />)}
        </div>
      ) : (
        <>
          {/* Expiring Certifications Alert */}
          {expiringSoon.length > 0 && (
            <Card className="border-amber-300 dark:border-amber-700">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2 text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="h-4 w-4" />
                  1年以内に期限切れの認定 ({expiringSoon.length}件)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {expiringSoon.map(({ dentist, skill }) => (
                    <Link key={`${dentist.id}-${skill.id}`} href={`/dentists/${dentist.id}`}>
                      <div className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium">{dentist.lastName} {dentist.firstName}</span>
                          <span className="text-sm text-muted-foreground">{skill.name}</span>
                        </div>
                        <Badge variant="outline" className="text-xs text-amber-700 dark:text-amber-400 border-amber-300">
                          期限: {skill.expiryDate}
                        </Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            {/* Specialty Distribution */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Award className="h-4 w-4 text-primary" />
                  専門分野分布
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {sortedSpecialties.map(([name, count]) => (
                    <div key={name} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">{name}</span>
                        <span className="text-xs text-muted-foreground tabular-nums">{count}名</span>
                      </div>
                      <Progress value={(count / (dentists?.length || 1)) * 100} className="h-1.5" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Certification holders */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  認定・専門医一覧
                </CardTitle>
              </CardHeader>
              <CardContent>
                {allCerts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">認定データがありません</p>
                ) : (
                  <div className="space-y-2">
                    {allCerts.map(({ dentist, skill }) => (
                      <Link key={`${dentist.id}-${skill.id}`} href={`/dentists/${dentist.id}`}>
                        <div className="flex items-center justify-between py-1.5 hover:bg-muted/50 rounded px-2 transition-colors cursor-pointer">
                          <div>
                            <span className="text-sm font-medium">{dentist.lastName} {dentist.firstName}</span>
                            <p className="text-xs text-muted-foreground">{skill.name}</p>
                          </div>
                          <Badge variant="secondary" className="text-xs">
                            {skill.expiryDate ? `~${skill.expiryDate}` : "取得済"}
                          </Badge>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Skill Level Averages */}
            {Object.keys(skillLevelMap).length > 0 && (
              <Card className="md:col-span-2">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">スキルレベル平均</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {Object.entries(skillLevelMap).map(([name, { total, count }]) => {
                      const avg = total / count;
                      return (
                        <div key={name} className="text-center p-3 rounded-lg bg-muted/50">
                          <p className="text-xs text-muted-foreground mb-1">{name}</p>
                          <p className="text-xl font-bold tabular-nums">{avg.toFixed(1)}</p>
                          <p className="text-xs text-muted-foreground">{count}名</p>
                          <Progress value={avg * 20} className="h-1 mt-2" />
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </>
      )}
    </div>
  );
}
