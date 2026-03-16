import { Link, useLocation } from "wouter";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  Users,
  Award,
  ClipboardCheck,
  CalendarDays,
  GraduationCap,
  LayoutDashboard,
  Grid3x3,
  TableProperties,
  Shuffle,
  Network,
  ListChecks,
  FileSpreadsheet,
  GitPullRequestArrow,
  BookmarkPlus,
} from "lucide-react";

const menuGroups = [
  {
    label: "ダッシュボード",
    items: [
      { title: "ダッシュボード", url: "/", icon: LayoutDashboard },
    ],
  },
  {
    label: "人材管理",
    items: [
      { title: "医師一覧", url: "/dentists", icon: Users },
      { title: "スキル・資格", url: "/skills", icon: Award },
      { title: "スキルマップ", url: "/skill-map", icon: TableProperties },
      { title: "CSV管理", url: "/csv-management", icon: FileSpreadsheet },
    ],
  },
  {
    label: "評価・分析",
    items: [
      { title: "人事評価", url: "/evaluations", icon: ClipboardCheck },
      { title: "評価ワークフロー", url: "/evaluation-workflow", icon: GitPullRequestArrow },
      { title: "9ボックス", url: "/nine-box", icon: Grid3x3 },
    ],
  },
  {
    label: "組織・配置",
    items: [
      { title: "シャッフルフェイス", url: "/shuffle-face", icon: Shuffle },
      { title: "組織図", url: "/synapse-tree", icon: Network },
      { title: "配置管理", url: "/assignments", icon: CalendarDays },
    ],
  },
  {
    label: "その他",
    items: [
      { title: "ピックアップリスト", url: "/pickup-lists", icon: BookmarkPlus },
      { title: "勉強会", url: "/study", icon: GraduationCap },
    ],
  },
];

export function AppSidebar() {
  const [location] = useLocation();

  return (
    <Sidebar>
      <SidebarHeader className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" />
              <path d="M8 14s1.5 2 4 2 4-2 4-2" />
              <circle cx="9" cy="10" r="1" fill="white" />
              <circle cx="15" cy="10" r="1" fill="white" />
            </svg>
          </div>
          <div>
            <h1 className="text-sm font-bold text-sidebar-foreground" data-testid="text-app-title">DentalTM</h1>
            <p className="text-xs text-muted-foreground">歯科医師タレント管理</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        {menuGroups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const isActive = location === item.url || (item.url !== "/" && location.startsWith(item.url));
                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton asChild isActive={isActive}>
                        <Link href={item.url} data-testid={`nav-${item.url.replace("/", "") || "dashboard"}`}>
                          <item.icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="p-4 border-t border-sidebar-border">
        <p className="text-xs text-muted-foreground">
          DentalTM v2.0
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}
