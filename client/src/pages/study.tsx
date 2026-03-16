import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Calendar,
  MapPin,
  Users,
  CheckCircle2,
  XCircle,
  Plus,
  BookOpen,
} from "lucide-react";
import type { Dentist, StudySession, StudyParticipation } from "@shared/schema";

const avatarColors = [
  "bg-teal-500", "bg-blue-500", "bg-purple-500", "bg-rose-500",
  "bg-amber-500", "bg-emerald-500", "bg-indigo-500", "bg-orange-500",
];

const categoryColors: Record<string, string> = {
  "症例検討": "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  "技術研修": "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  "必修研修": "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  "外部セミナー": "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
};

export default function StudyPage() {
  const [selectedSession, setSelectedSession] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newSession, setNewSession] = useState({
    title: "", description: "", date: "", location: "", instructor: "",
    maxParticipants: "", category: "",
  });
  const { toast } = useToast();

  const { data: sessions, isLoading: loadingSessions } = useQuery<StudySession[]>({
    queryKey: ["/api/study-sessions"],
    queryFn: () => apiRequest("GET", "/api/study-sessions").then(r => r.json()),
  });

  const { data: dentists } = useQuery<Dentist[]>({
    queryKey: ["/api/dentists"],
    queryFn: () => apiRequest("GET", "/api/dentists").then(r => r.json()),
  });

  const { data: participations, isLoading: loadingParticipations } = useQuery<StudyParticipation[]>({
    queryKey: ["/api/study-sessions", selectedSession, "participations"],
    queryFn: () => apiRequest("GET", `/api/study-sessions/${selectedSession}/participations`).then(r => r.json()),
    enabled: !!selectedSession,
  });

  const createSessionMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiRequest("POST", "/api/study-sessions", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/study-sessions"] });
      setDialogOpen(false);
      setNewSession({ title: "", description: "", date: "", location: "", instructor: "", maxParticipants: "", category: "" });
      toast({ title: "勉強会を作成しました" });
    },
  });

  const dentistMap = new Map(dentists?.map(d => [d.id, d]) ?? []);

  const activeSession = sessions?.find(s => s.id === selectedSession);

  const attendedCount = participations?.filter(p => p.attended).length ?? 0;
  const passedCount = participations?.filter(p => p.testPassed).length ?? 0;
  const avgScore = participations
    ?.filter(p => p.testScore != null)
    .reduce((sum, p, _, arr) => sum + (p.testScore || 0) / arr.length, 0) ?? 0;

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" data-testid="text-page-title">勉強会管理</h1>
          <p className="text-sm text-muted-foreground mt-1">勉強会の参加管理・テスト結果を管理</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2" data-testid="button-add-session">
              <Plus className="h-4 w-4" />
              勉強会追加
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>勉強会を作成</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 pt-2">
              <Input
                placeholder="タイトル"
                value={newSession.title}
                onChange={(e) => setNewSession(p => ({ ...p, title: e.target.value }))}
                data-testid="input-session-title"
              />
              <Textarea
                placeholder="説明"
                value={newSession.description}
                onChange={(e) => setNewSession(p => ({ ...p, description: e.target.value }))}
                rows={2}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  type="date"
                  value={newSession.date}
                  onChange={(e) => setNewSession(p => ({ ...p, date: e.target.value }))}
                  data-testid="input-session-date"
                />
                <Input
                  placeholder="場所"
                  value={newSession.location}
                  onChange={(e) => setNewSession(p => ({ ...p, location: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  placeholder="講師名"
                  value={newSession.instructor}
                  onChange={(e) => setNewSession(p => ({ ...p, instructor: e.target.value }))}
                />
                <Input
                  type="number"
                  placeholder="定員"
                  value={newSession.maxParticipants}
                  onChange={(e) => setNewSession(p => ({ ...p, maxParticipants: e.target.value }))}
                />
              </div>
              <Select value={newSession.category} onValueChange={(v) => setNewSession(p => ({ ...p, category: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="カテゴリ" />
                </SelectTrigger>
                <SelectContent>
                  {["症例検討", "技術研修", "必修研修", "外部セミナー"].map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                className="w-full"
                disabled={!newSession.title || !newSession.date || createSessionMutation.isPending}
                onClick={() => {
                  createSessionMutation.mutate({
                    title: newSession.title,
                    description: newSession.description || undefined,
                    date: newSession.date,
                    location: newSession.location || undefined,
                    instructor: newSession.instructor || undefined,
                    maxParticipants: newSession.maxParticipants ? Number(newSession.maxParticipants) : undefined,
                    category: newSession.category || undefined,
                  });
                }}
                data-testid="button-save-session"
              >
                {createSessionMutation.isPending ? "作成中..." : "作成する"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Session list */}
        <div className="md:col-span-1 space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground">勉強会一覧</h2>
          {loadingSessions ? (
            <div className="space-y-2">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-20" />)}
            </div>
          ) : (
            <div className="space-y-2">
              {sessions?.map(session => (
                <Card
                  key={session.id}
                  className={`cursor-pointer transition-colors ${selectedSession === session.id ? "border-primary bg-accent/50" : "hover:border-primary/30"}`}
                  onClick={() => setSelectedSession(session.id)}
                  data-testid={`card-session-${session.id}`}
                >
                  <CardContent className="p-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold leading-tight">{session.title}</p>
                      {session.category && (
                        <Badge variant="secondary" className={`text-[10px] shrink-0 ${categoryColors[session.category] || ""}`}>
                          {session.category}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {session.date}
                      </span>
                      {session.location && (
                        <span className="flex items-center gap-1 truncate">
                          <MapPin className="h-3 w-3" />
                          {session.location}
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Session detail */}
        <div className="md:col-span-2">
          {!selectedSession ? (
            <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
              <BookOpen className="h-8 w-8 mb-2 text-muted-foreground/50" />
              <p className="text-sm">勉強会を選択してください</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activeSession && (
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-base font-bold">{activeSession.title}</CardTitle>
                        {activeSession.description && (
                          <p className="text-sm text-muted-foreground mt-1">{activeSession.description}</p>
                        )}
                      </div>
                      {activeSession.category && (
                        <Badge className={categoryColors[activeSession.category] || ""}>
                          {activeSession.category}
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        <span>{activeSession.date}</span>
                      </div>
                      {activeSession.location && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="h-4 w-4" />
                          <span>{activeSession.location}</span>
                        </div>
                      )}
                      {activeSession.instructor && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Users className="h-4 w-4" />
                          <span>{activeSession.instructor}</span>
                        </div>
                      )}
                      {activeSession.maxParticipants && (
                        <div className="text-muted-foreground">
                          定員: {activeSession.maxParticipants}名
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Stats */}
              {participations && participations.length > 0 && (
                <div className="grid grid-cols-3 gap-3">
                  <Card>
                    <CardContent className="p-3 text-center">
                      <p className="text-lg font-bold tabular-nums">{attendedCount}/{participations.length}</p>
                      <p className="text-xs text-muted-foreground">出席率</p>
                      <Progress value={(attendedCount / participations.length) * 100} className="h-1 mt-2" />
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-3 text-center">
                      <p className="text-lg font-bold tabular-nums">{passedCount}</p>
                      <p className="text-xs text-muted-foreground">テスト合格</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-3 text-center">
                      <p className="text-lg font-bold tabular-nums">{avgScore > 0 ? avgScore.toFixed(0) : "-"}</p>
                      <p className="text-xs text-muted-foreground">平均点</p>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Participation list */}
              {loadingParticipations ? (
                <Skeleton className="h-32" />
              ) : participations && participations.length > 0 ? (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold">参加者一覧</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {participations.map(p => {
                        const d = dentistMap.get(p.dentistId);
                        if (!d) return null;
                        const colorIndex = (d.id - 1) % avatarColors.length;
                        return (
                          <div key={p.id} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                            <Avatar className={`h-8 w-8 ${avatarColors[colorIndex]} text-white`}>
                              <AvatarFallback className={`${avatarColors[colorIndex]} text-white text-xs font-bold`}>
                                {d.lastName.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium">{d.lastName} {d.firstName}</p>
                              <p className="text-xs text-muted-foreground">{d.position}</p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              {p.attended ? (
                                <Badge variant="secondary" className="text-xs gap-1 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
                                  <CheckCircle2 className="h-3 w-3" />
                                  出席
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="text-xs gap-1 bg-gray-100 text-gray-500 dark:bg-gray-800/30 dark:text-gray-400">
                                  <XCircle className="h-3 w-3" />
                                  欠席
                                </Badge>
                              )}
                              {p.testScore != null && (
                                <div className="text-right">
                                  <span className={`text-sm font-bold tabular-nums ${p.testPassed ? "text-green-600 dark:text-green-400" : "text-red-500"}`}>
                                    {p.testScore}点
                                  </span>
                                  {p.testPassed != null && (
                                    <p className="text-[10px] text-muted-foreground">
                                      {p.testPassed ? "合格" : "不合格"}
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  参加者データがありません
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
