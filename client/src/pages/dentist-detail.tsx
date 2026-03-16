import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Mail, Phone, Calendar, Building2, Award, Star, FileText, Download } from "lucide-react";
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Legend
} from "recharts";
import type { Dentist, Clinic, Skill, Evaluation, EvaluationWorkflow } from "@shared/schema";
import { avatarColors, rankColors } from "@/lib/constants";
import { generateStaffCardPDF, generateEvaluationSheetPDF } from "@/lib/export-utils";

export default function DentistDetail() {
  const [, params] = useRoute("/dentists/:id");
  const id = Number(params?.id);

  const { data: dentist, isLoading } = useQuery<Dentist>({
    queryKey: ["/api/dentists", id],
    queryFn: () => apiRequest("GET", `/api/dentists/${id}`).then(r => r.json()),
    enabled: !!id,
  });

  const { data: clinics } = useQuery<Clinic[]>({
    queryKey: ["/api/clinics"],
    queryFn: () => apiRequest("GET", "/api/clinics").then(r => r.json()),
  });

  const { data: skills } = useQuery<Skill[]>({
    queryKey: ["/api/dentists", id, "skills"],
    queryFn: () => apiRequest("GET", `/api/dentists/${id}/skills`).then(r => r.json()),
    enabled: !!id,
  });

  const { data: evaluations } = useQuery<Evaluation[]>({
    queryKey: ["/api/dentists", id, "evaluations"],
    queryFn: () => apiRequest("GET", `/api/dentists/${id}/evaluations`).then(r => r.json()),
    enabled: !!id,
  });

  const { data: allSkills } = useQuery<Skill[]>({
    queryKey: ["/api/skills"],
    queryFn: () => apiRequest("GET", "/api/skills").then(r => r.json()),
  });

  const { data: workflows } = useQuery<EvaluationWorkflow[]>({
    queryKey: ["/api/dentists", id, "workflows"],
    queryFn: () => apiRequest("GET", `/api/dentists/${id}/workflows`).then(r => r.json()),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="space-y-4 max-w-4xl">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!dentist) {
    return <div className="text-muted-foreground">医師が見つかりませんでした</div>;
  }

  const clinic = clinics?.find(c => c.id === dentist.clinicId);
  const colorIndex = (dentist.id - 1) % avatarColors.length;

  const qualifications = skills?.filter(s => s.category === "資格") ?? [];
  const certifications = skills?.filter(s => s.category === "認定") ?? [];
  const skillList = skills?.filter(s => s.category === "スキル") ?? [];

  const skillCategories = ["CR", "根管治療", "抜歯", "インプラント", "矯正", "審美", "小児", "歯周外科", "義歯", "予防"];
  const mySkillMap = new Map<string, number>();
  skillList.forEach(s => mySkillMap.set(s.name, s.level || 0));

  const orgAvg = new Map<string, { total: number; count: number }>();
  allSkills?.filter(s => s.category === "スキル").forEach(s => {
    if (!orgAvg.has(s.name)) orgAvg.set(s.name, { total: 0, count: 0 });
    const entry = orgAvg.get(s.name)!;
    entry.total += s.level || 0;
    entry.count += 1;
  });

  const radarData = skillCategories
    .filter(cat => mySkillMap.has(cat))
    .map(cat => ({
      subject: cat,
      個人: mySkillMap.get(cat) || 0,
      全体平均: orgAvg.has(cat) ? Number((orgAvg.get(cat)!.total / orgAvg.get(cat)!.count).toFixed(1)) : 0,
    }));

  const latestEval = evaluations?.length ? evaluations[evaluations.length - 1] : null;
  const evalRadarData = latestEval ? [
    { subject: "技術力", score: latestEval.technicalScore ?? 0 },
    { subject: "患者対応", score: latestEval.patientCareScore ?? 0 },
    { subject: "チームワーク", score: latestEval.teamworkScore ?? 0 },
    { subject: "リーダーシップ", score: latestEval.leadershipScore ?? 0 },
    { subject: "成長性", score: latestEval.growthScore ?? 0 },
  ] : [];

  const phaseLabel: Record<string, string> = { self: "自己評価", primary: "一次評価（院長）", final: "最終評価（理事長）" };
  const statusLabel: Record<string, string> = { pending: "未着手", submitted: "提出済", approved: "承認済" };
  const statusColor: Record<string, string> = {
    pending: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
    submitted: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
    approved: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <Link href="/dentists">
        <Button variant="ghost" size="sm" className="gap-2" data-testid="button-back">
          <ArrowLeft className="h-4 w-4" />
          医師一覧に戻る
        </Button>
      </Link>

      {/* Profile Header */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-start gap-6">
            <Avatar className={`h-20 w-20 ${avatarColors[colorIndex]} text-white shrink-0`}>
              <AvatarFallback className={`${avatarColors[colorIndex]} text-white text-2xl font-bold`}>
                {dentist.lastName.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-3 flex-1">
              <div className="flex items-start justify-between">
                <div>
                  <h1 className="text-xl font-bold" data-testid="text-dentist-name">
                    {dentist.lastName} {dentist.firstName}
                  </h1>
                  <p className="text-sm text-muted-foreground">
                    {dentist.lastNameKana} {dentist.firstNameKana}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => generateStaffCardPDF(dentist, clinic, latestEval ?? undefined, skills ?? [])}
                  >
                    <FileText className="h-4 w-4 mr-1" />
                    個人票PDF
                  </Button>
                  {latestEval && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => generateEvaluationSheetPDF(dentist, latestEval)}
                    >
                      <Download className="h-4 w-4 mr-1" />
                      評価シートPDF
                    </Button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {dentist.position && <Badge>{dentist.position}</Badge>}
                {dentist.employmentType && <Badge variant="outline">{dentist.employmentType}</Badge>}
                <Badge variant="secondary">{dentist.employeeId}</Badge>
                {latestEval?.overallRank && (
                  <Badge className={`text-sm font-bold ${rankColors[latestEval.overallRank] || ""}`}>
                    ランク {latestEval.overallRank}
                  </Badge>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-muted-foreground">
                {clinic && (
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4" />
                    <span>{clinic.name}</span>
                  </div>
                )}
                {dentist.hireDate && (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    <span>入職: {dentist.hireDate}</span>
                  </div>
                )}
                {dentist.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    <span>{dentist.email}</span>
                  </div>
                )}
                {dentist.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    <span>{dentist.phone}</span>
                  </div>
                )}
              </div>
              {dentist.specialties && dentist.specialties.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {dentist.specialties.map((s) => (
                    <Badge key={s} variant="outline" className="text-xs">{s}</Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="skills">
        <TabsList>
          <TabsTrigger value="skills" data-testid="tab-skills">スキル・資格</TabsTrigger>
          <TabsTrigger value="evaluations" data-testid="tab-evaluations">人事評価</TabsTrigger>
          <TabsTrigger value="workflow">ワークフロー</TabsTrigger>
        </TabsList>

        <TabsContent value="skills" className="space-y-4 mt-4">
          {radarData.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">スキルレーダー</CardTitle>
                <p className="text-xs text-muted-foreground">個人のスキルレベル vs 全体平均</p>
              </CardHeader>
              <CardContent className="pb-4">
                <div className="w-full h-[320px]" data-testid="chart-skill-radar">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData} outerRadius="75%">
                      <PolarGrid stroke="hsl(var(--border))" />
                      <PolarAngleAxis
                        dataKey="subject"
                        tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      />
                      <PolarRadiusAxis
                        angle={90}
                        domain={[0, 5]}
                        tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                        tickCount={6}
                      />
                      <Radar
                        name="個人"
                        dataKey="個人"
                        stroke="hsl(var(--primary))"
                        fill="hsl(var(--primary))"
                        fillOpacity={0.25}
                        strokeWidth={2}
                      />
                      <Radar
                        name="全体平均"
                        dataKey="全体平均"
                        stroke="hsl(var(--muted-foreground))"
                        fill="hsl(var(--muted-foreground))"
                        fillOpacity={0.1}
                        strokeWidth={1.5}
                        strokeDasharray="4 4"
                      />
                      <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          {qualifications.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Award className="h-4 w-4 text-primary" />
                  資格
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {qualifications.map(q => (
                    <div key={q.id} className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
                      <span className="text-sm">{q.name}</span>
                      <span className="text-xs text-muted-foreground">{q.acquiredDate}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {certifications.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Star className="h-4 w-4 text-amber-500" />
                  認定・専門医
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {certifications.map(c => (
                    <div key={c.id} className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
                      <div>
                        <span className="text-sm font-medium">{c.name}</span>
                        {c.expiryDate && (
                          <p className="text-xs text-muted-foreground">有効期限: {c.expiryDate}</p>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">取得: {c.acquiredDate}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {skillList.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">スキルレベル</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {skillList.map(s => (
                    <div key={s.id} className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">{s.name}</span>
                        <span className="text-xs font-medium text-muted-foreground">
                          Lv.{s.level}/5
                        </span>
                      </div>
                      <Progress value={(s.level || 0) * 20} className="h-2" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {skills?.length === 0 && (
            <div className="text-center py-8 text-muted-foreground text-sm">
              スキル・資格データがありません
            </div>
          )}
        </TabsContent>

        <TabsContent value="evaluations" className="space-y-4 mt-4">
          {evalRadarData.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-semibold">評価レーダー</CardTitle>
                    <p className="text-xs text-muted-foreground">{latestEval?.period}</p>
                  </div>
                  {latestEval?.overallRank && (
                    <Badge className={`text-lg font-bold ${rankColors[latestEval.overallRank] || ""}`}>
                      {latestEval.overallRank}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pb-4">
                <div className="w-full h-[280px]" data-testid="chart-eval-radar">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={evalRadarData} outerRadius="75%">
                      <PolarGrid stroke="hsl(var(--border))" />
                      <PolarAngleAxis
                        dataKey="subject"
                        tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      />
                      <PolarRadiusAxis
                        angle={90}
                        domain={[0, 5]}
                        tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                        tickCount={6}
                      />
                      <Radar
                        name="評価"
                        dataKey="score"
                        stroke="hsl(var(--chart-2))"
                        fill="hsl(var(--chart-2))"
                        fillOpacity={0.3}
                        strokeWidth={2}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          {evaluations && evaluations.length > 0 ? (
            evaluations.map(ev => (
              <Card key={ev.id} data-testid={`card-evaluation-${ev.id}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold">{ev.period}</CardTitle>
                    {ev.overallRank && (
                      <Badge className={`text-sm font-bold ${rankColors[ev.overallRank] || ""}`}>
                        {ev.overallRank}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">評価者: {ev.evaluatorName} / {ev.evaluationDate}</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {[
                      { label: "技術力", score: ev.technicalScore },
                      { label: "患者対応", score: ev.patientCareScore },
                      { label: "チームワーク", score: ev.teamworkScore },
                      { label: "リーダーシップ", score: ev.leadershipScore },
                      { label: "成長性", score: ev.growthScore },
                      { label: "総合", score: ev.overallScore },
                    ].map(item => (
                      <div key={item.label} className="text-center p-2 rounded-lg bg-muted/50">
                        <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
                        <p className="text-lg font-bold tabular-nums">{item.score ?? "-"}</p>
                      </div>
                    ))}
                  </div>
                  {ev.strengths && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">強み</p>
                      <p className="text-sm">{ev.strengths}</p>
                    </div>
                  )}
                  {ev.improvements && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">改善点</p>
                      <p className="text-sm">{ev.improvements}</p>
                    </div>
                  )}
                  {ev.goals && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">目標</p>
                      <p className="text-sm">{ev.goals}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="text-center py-8 text-muted-foreground text-sm">
              評価データがありません
            </div>
          )}
        </TabsContent>

        <TabsContent value="workflow" className="space-y-4 mt-4">
          {workflows && workflows.length > 0 ? (
            <div className="space-y-4">
              {/* Group workflows by evaluationId */}
              {Array.from(new Set(workflows.map(w => w.evaluationId))).map(evalId => {
                const evalWorkflows = workflows.filter(w => w.evaluationId === evalId);
                const relatedEval = evaluations?.find(e => e.id === evalId);
                return (
                  <Card key={evalId}>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-semibold">
                        {relatedEval?.period ?? `評価 #${evalId}`}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {["self", "primary", "final"].map(phase => {
                          const wf = evalWorkflows.find(w => w.phase === phase);
                          if (!wf) return null;
                          return (
                            <div key={phase} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                              <div>
                                <p className="text-sm font-medium">{phaseLabel[phase] ?? phase}</p>
                                {wf.submittedAt && (
                                  <p className="text-xs text-muted-foreground">提出: {wf.submittedAt}</p>
                                )}
                              </div>
                              <Badge className={statusColor[wf.status] ?? ""}>
                                {statusLabel[wf.status] ?? wf.status}
                              </Badge>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground text-sm">
              ワークフローデータがありません
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
