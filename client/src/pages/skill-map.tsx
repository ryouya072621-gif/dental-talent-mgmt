import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import type { Dentist, Skill, Clinic } from "@shared/schema";

const avatarColors = [
  "bg-teal-500", "bg-blue-500", "bg-purple-500", "bg-rose-500",
  "bg-amber-500", "bg-emerald-500", "bg-indigo-500", "bg-orange-500",
];

const skillCategories = ["CR", "根管治療", "抜歯", "インプラント", "矯正", "審美", "小児", "歯周外科", "義歯", "予防"];

function LevelCell({ level }: { level: number | null }) {
  if (!level || level === 0) return <span className="text-muted-foreground/30">-</span>;

  const colors = [
    "", // 0
    "bg-red-200 dark:bg-red-900/40 text-red-800 dark:text-red-300",
    "bg-orange-200 dark:bg-orange-900/40 text-orange-800 dark:text-orange-300",
    "bg-yellow-200 dark:bg-yellow-900/40 text-yellow-800 dark:text-yellow-300",
    "bg-blue-200 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300",
    "bg-emerald-200 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300",
  ];

  // Star display: filled circles
  return (
    <div className="flex items-center justify-center gap-[2px]">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className={`w-2 h-2 rounded-full ${i < level ? colors[level] : "bg-muted"}`}
        />
      ))}
    </div>
  );
}

export default function SkillMapPage() {
  const { data: dentists, isLoading: l1 } = useQuery<Dentist[]>({
    queryKey: ["/api/dentists"],
    queryFn: () => apiRequest("GET", "/api/dentists").then(r => r.json()),
  });
  const { data: allSkills, isLoading: l2 } = useQuery<Skill[]>({
    queryKey: ["/api/skills"],
    queryFn: () => apiRequest("GET", "/api/skills").then(r => r.json()),
  });
  const { data: clinics } = useQuery<Clinic[]>({
    queryKey: ["/api/clinics"],
    queryFn: () => apiRequest("GET", "/api/clinics").then(r => r.json()),
  });

  const isLoading = l1 || l2;

  // Build skill map: dentistId -> { skillName -> level }
  const skillMap = new Map<number, Map<string, number>>();
  allSkills?.filter(s => s.category === "スキル").forEach(s => {
    if (!skillMap.has(s.dentistId)) skillMap.set(s.dentistId, new Map());
    skillMap.get(s.dentistId)!.set(s.name, s.level || 0);
  });

  // Calculate averages
  const avgLevels: Record<string, { total: number; count: number }> = {};
  skillCategories.forEach(cat => { avgLevels[cat] = { total: 0, count: 0 }; });
  skillMap.forEach((skills) => {
    skillCategories.forEach(cat => {
      const lv = skills.get(cat);
      if (lv) {
        avgLevels[cat].total += lv;
        avgLevels[cat].count += 1;
      }
    });
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold" data-testid="text-page-title">スキルマップ</h1>
        <p className="text-sm text-muted-foreground mt-1">星取表形式で全医師のスキルレベルを一覧表示</p>
      </div>

      {isLoading ? (
        <Skeleton className="h-[500px] w-full" />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm" data-testid="table-skill-map">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="text-left p-3 font-semibold text-xs sticky left-0 bg-muted/50 z-10 min-w-[160px]">
                      医師名
                    </th>
                    <th className="text-center p-3 font-semibold text-xs min-w-[60px]">拠点</th>
                    {skillCategories.map(cat => (
                      <th key={cat} className="text-center p-2 font-semibold text-xs min-w-[80px]">
                        <span className="writing-vertical-lr sm:writing-horizontal-tb">{cat}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {dentists?.map((d) => {
                    const skills = skillMap.get(d.id);
                    const colorIndex = (d.id - 1) % avatarColors.length;
                    const clinic = clinics?.find(c => c.id === d.clinicId);
                    const clinicShort = clinic?.name?.replace("さくら歯科 ", "") || "";
                    return (
                      <tr
                        key={d.id}
                        className="border-b border-border hover:bg-muted/30 transition-colors"
                        data-testid={`row-dentist-${d.id}`}
                      >
                        <td className="p-2 sticky left-0 bg-background z-10">
                          <Link href={`/dentists/${d.id}`}>
                            <div className="flex items-center gap-2 cursor-pointer hover:opacity-80">
                              <Avatar className={`h-7 w-7 ${avatarColors[colorIndex]} text-white shrink-0`}>
                                <AvatarFallback className={`${avatarColors[colorIndex]} text-white text-[10px] font-bold`}>
                                  {d.lastName.charAt(0)}
                                </AvatarFallback>
                              </Avatar>
                              <div className="min-w-0">
                                <p className="text-xs font-medium truncate">{d.lastName} {d.firstName}</p>
                                <p className="text-[10px] text-muted-foreground">{d.position}</p>
                              </div>
                            </div>
                          </Link>
                        </td>
                        <td className="text-center p-2">
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                            {clinicShort}
                          </Badge>
                        </td>
                        {skillCategories.map(cat => (
                          <td key={cat} className="text-center p-2">
                            <LevelCell level={skills?.get(cat) ?? null} />
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                  {/* Average row */}
                  <tr className="border-t-2 border-primary/30 bg-muted/30 font-semibold">
                    <td className="p-2 sticky left-0 bg-muted/30 z-10">
                      <span className="text-xs text-primary font-bold">全体平均</span>
                    </td>
                    <td className="text-center p-2">
                      <span className="text-[10px] text-muted-foreground">-</span>
                    </td>
                    {skillCategories.map(cat => {
                      const { total, count } = avgLevels[cat];
                      const avg = count > 0 ? (total / count).toFixed(1) : "-";
                      return (
                        <td key={cat} className="text-center p-2">
                          <span className="text-xs font-bold tabular-nums text-primary">{avg}</span>
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Legend */}
            <div className="p-4 border-t border-border">
              <p className="text-xs font-semibold text-muted-foreground mb-2">レベル凡例</p>
              <div className="flex flex-wrap gap-4">
                {[1, 2, 3, 4, 5].map(level => (
                  <div key={level} className="flex items-center gap-2">
                    <LevelCell level={level} />
                    <span className="text-xs text-muted-foreground">Lv.{level}</span>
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
