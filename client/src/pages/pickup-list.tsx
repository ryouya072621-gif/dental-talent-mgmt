import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2, UserPlus, X, List } from "lucide-react";
import { avatarColors, positionColors } from "@/lib/constants";
import type { Dentist, Clinic, PickupList, PickupListMember } from "@shared/schema";

export default function PickupListPage() {
  const [selectedListId, setSelectedListId] = useState<number | null>(null);
  const [newListName, setNewListName] = useState("");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [addMemberDialogOpen, setAddMemberDialogOpen] = useState(false);
  const [selectedDentistIds, setSelectedDentistIds] = useState<number[]>([]);

  // --- Queries ---
  const { data: pickupLists, isLoading: listsLoading } = useQuery<PickupList[]>({
    queryKey: ["/api/pickup-lists"],
    queryFn: () => apiRequest("GET", "/api/pickup-lists").then(r => r.json()),
  });

  const { data: members, isLoading: membersLoading } = useQuery<PickupListMember[]>({
    queryKey: ["/api/pickup-lists", selectedListId, "members"],
    queryFn: () => apiRequest("GET", `/api/pickup-lists/${selectedListId}/members`).then(r => r.json()),
    enabled: selectedListId !== null,
  });

  const { data: dentists } = useQuery<Dentist[]>({
    queryKey: ["/api/dentists"],
    queryFn: () => apiRequest("GET", "/api/dentists").then(r => r.json()),
  });

  const { data: clinics } = useQuery<Clinic[]>({
    queryKey: ["/api/clinics"],
    queryFn: () => apiRequest("GET", "/api/clinics").then(r => r.json()),
  });

  // --- Lookup maps ---
  const dentistMap = new Map(dentists?.map(d => [d.id, d]) ?? []);
  const clinicMap = new Map(clinics?.map(c => [c.id, c]) ?? []);

  // --- All members across all lists (for badge counts) ---
  const allMemberQueries = pickupLists?.map(list => list.id) ?? [];
  // We'll compute member counts from the members query for the selected list,
  // and use a separate approach for counts in the sidebar.

  // For member counts per list, we query each list's members
  const { data: allMembers } = useQuery<Record<number, number>>({
    queryKey: ["/api/pickup-lists", "all-member-counts"],
    queryFn: async () => {
      const counts: Record<number, number> = {};
      if (!pickupLists) return counts;
      await Promise.all(
        pickupLists.map(async (list) => {
          const res = await apiRequest("GET", `/api/pickup-lists/${list.id}/members`);
          const data: PickupListMember[] = await res.json();
          counts[list.id] = data.length;
        })
      );
      return counts;
    },
    enabled: !!pickupLists && pickupLists.length > 0,
  });

  // --- Mutations ---
  const createListMutation = useMutation({
    mutationFn: async (name: string) => {
      const res = await apiRequest("POST", "/api/pickup-lists", {
        name,
        createdAt: new Date().toISOString(),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pickup-lists"] });
      setNewListName("");
      setCreateDialogOpen(false);
    },
  });

  const deleteListMutation = useMutation({
    mutationFn: async (listId: number) => {
      await apiRequest("DELETE", `/api/pickup-lists/${listId}`);
    },
    onSuccess: (_, deletedId) => {
      queryClient.invalidateQueries({ queryKey: ["/api/pickup-lists"] });
      if (selectedListId === deletedId) {
        setSelectedListId(null);
      }
    },
  });

  const addMembersMutation = useMutation({
    mutationFn: async (dentistIds: number[]) => {
      await Promise.all(
        dentistIds.map(dentistId =>
          apiRequest("POST", "/api/pickup-list-members", {
            listId: selectedListId,
            dentistId,
          })
        )
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pickup-lists", selectedListId, "members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/pickup-lists", "all-member-counts"] });
      setSelectedDentistIds([]);
      setAddMemberDialogOpen(false);
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: async (memberId: number) => {
      await apiRequest("DELETE", `/api/pickup-list-members/${memberId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pickup-lists", selectedListId, "members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/pickup-lists", "all-member-counts"] });
    },
  });

  // --- Derived data ---
  const selectedList = pickupLists?.find(l => l.id === selectedListId);
  const memberDentistIds = new Set(members?.map(m => m.dentistId) ?? []);
  const availableDentists = dentists?.filter(d => !memberDentistIds.has(d.id)) ?? [];

  const handleToggleDentist = (dentistId: number) => {
    setSelectedDentistIds(prev =>
      prev.includes(dentistId)
        ? prev.filter(id => id !== dentistId)
        : [...prev, dentistId]
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold" data-testid="text-page-title">ピックアップリスト</h1>
        <p className="text-sm text-muted-foreground mt-1">任意のメンバーをリストにまとめて管理</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">
        {/* Left Panel: List of pickup lists */}
        <div className="space-y-4">
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="w-full" data-testid="btn-create-list">
                <Plus className="h-4 w-4 mr-2" />
                新規リスト作成
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>新規リスト作成</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-2">
                <Input
                  placeholder="リスト名を入力..."
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  data-testid="input-list-name"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newListName.trim()) {
                      createListMutation.mutate(newListName.trim());
                    }
                  }}
                />
              </div>
              <DialogFooter>
                <Button
                  onClick={() => createListMutation.mutate(newListName.trim())}
                  disabled={!newListName.trim() || createListMutation.isPending}
                  data-testid="btn-submit-create-list"
                >
                  作成
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {listsLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : pickupLists && pickupLists.length > 0 ? (
            <ScrollArea className="h-[calc(100vh-280px)]">
              <div className="space-y-2 pr-2">
                {pickupLists.map(list => {
                  const memberCount = allMembers?.[list.id] ?? 0;
                  const isSelected = selectedListId === list.id;
                  return (
                    <Card
                      key={list.id}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? "border-primary bg-primary/5"
                          : "hover:border-primary/50"
                      }`}
                      onClick={() => setSelectedListId(list.id)}
                      data-testid={`card-list-${list.id}`}
                    >
                      <CardContent className="p-3 flex items-center justify-between">
                        <div className="flex items-center gap-3 min-w-0">
                          <List className="h-4 w-4 text-muted-foreground shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">{list.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(list.createdAt).toLocaleDateString("ja-JP")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge variant="secondary" className="text-xs">
                            {memberCount}名
                          </Badge>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteListMutation.mutate(list.id);
                            }}
                            data-testid={`btn-delete-list-${list.id}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </ScrollArea>
          ) : (
            <Card>
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                リストがありません。新規リストを作成してください。
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Panel: Selected list members */}
        <div>
          {selectedList ? (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                <div>
                  <CardTitle className="text-lg" data-testid="text-selected-list-name">
                    {selectedList.name}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    {members?.length ?? 0}名のメンバー
                  </p>
                </div>
                <Dialog open={addMemberDialogOpen} onOpenChange={(open) => {
                  setAddMemberDialogOpen(open);
                  if (!open) setSelectedDentistIds([]);
                }}>
                  <DialogTrigger asChild>
                    <Button size="sm" data-testid="btn-add-member">
                      <UserPlus className="h-4 w-4 mr-2" />
                      メンバー追加
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>メンバー追加</DialogTitle>
                    </DialogHeader>
                    <ScrollArea className="h-[400px] pr-4">
                      <div className="space-y-1">
                        {availableDentists.length > 0 ? (
                          availableDentists.map(dentist => {
                            const clinic = clinicMap.get(dentist.clinicId ?? 0);
                            const colorIndex = (dentist.id - 1) % avatarColors.length;
                            const isChecked = selectedDentistIds.includes(dentist.id);
                            return (
                              <label
                                key={dentist.id}
                                className="flex items-center gap-3 p-2 rounded-md hover:bg-muted/50 cursor-pointer"
                                data-testid={`checkbox-dentist-${dentist.id}`}
                              >
                                <Checkbox
                                  checked={isChecked}
                                  onCheckedChange={() => handleToggleDentist(dentist.id)}
                                />
                                <Avatar className={`h-8 w-8 ${avatarColors[colorIndex]} text-white`}>
                                  <AvatarFallback className={`${avatarColors[colorIndex]} text-white text-xs font-bold`}>
                                    {dentist.lastName.charAt(0)}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-medium">
                                    {dentist.lastName} {dentist.firstName}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {dentist.position}
                                    {clinic && ` / ${clinic.name.replace("さくら歯科 ", "")}`}
                                  </p>
                                </div>
                              </label>
                            );
                          })
                        ) : (
                          <p className="text-sm text-muted-foreground text-center py-8">
                            追加可能なメンバーがいません
                          </p>
                        )}
                      </div>
                    </ScrollArea>
                    <DialogFooter>
                      <Button
                        onClick={() => addMembersMutation.mutate(selectedDentistIds)}
                        disabled={selectedDentistIds.length === 0 || addMembersMutation.isPending}
                        data-testid="btn-submit-add-members"
                      >
                        {selectedDentistIds.length > 0
                          ? `${selectedDentistIds.length}名を追加`
                          : "追加"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                {membersLoading ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-40 w-full" />
                    ))}
                  </div>
                ) : members && members.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {members.map(member => {
                      const dentist = dentistMap.get(member.dentistId);
                      if (!dentist) return null;
                      const clinic = clinicMap.get(dentist.clinicId ?? 0);
                      const colorIndex = (dentist.id - 1) % avatarColors.length;
                      return (
                        <Card
                          key={member.id}
                          className="relative group"
                          data-testid={`card-member-${member.id}`}
                        >
                          <Button
                            variant="ghost"
                            size="icon"
                            className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                            onClick={() => removeMemberMutation.mutate(member.id)}
                            data-testid={`btn-remove-member-${member.id}`}
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                          <CardContent className="p-4 flex flex-col items-center text-center gap-3">
                            <Avatar className={`h-14 w-14 ${avatarColors[colorIndex]} text-white`}>
                              <AvatarFallback className={`${avatarColors[colorIndex]} text-white text-lg font-bold`}>
                                {dentist.lastName.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="space-y-1">
                              <p className="text-sm font-semibold">
                                {dentist.lastName} {dentist.firstName}
                              </p>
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
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12 text-sm text-muted-foreground">
                    メンバーがいません。「メンバー追加」からメンバーを追加してください。
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <List className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
                <p className="text-sm text-muted-foreground">
                  左のリストから選択するか、新規リストを作成してください。
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
