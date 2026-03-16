import { Switch, Route, Router } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import Dashboard from "@/pages/dashboard";
import DentistList from "@/pages/dentist-list";
import DentistDetail from "@/pages/dentist-detail";
import SkillsOverview from "@/pages/skills-overview";
import EvaluationsPage from "@/pages/evaluations";
import NineBoxPage from "@/pages/nine-box";
import ShuffleFacePage from "@/pages/shuffle-face";
import SkillMapPage from "@/pages/skill-map";
import AssignmentsPage from "@/pages/assignments";
import StudyPage from "@/pages/study";
import SynapseTreePage from "@/pages/synapse-tree";
import PickupListPage from "@/pages/pickup-list";
import CsvManagementPage from "@/pages/csv-management";
import EvaluationWorkflowPage from "@/pages/evaluation-workflow";
import NotFound from "@/pages/not-found";

function AppRoutes() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/dentists" component={DentistList} />
      <Route path="/dentists/:id" component={DentistDetail} />
      <Route path="/skills" component={SkillsOverview} />
      <Route path="/evaluations" component={EvaluationsPage} />
      <Route path="/nine-box" component={NineBoxPage} />
      <Route path="/shuffle-face" component={ShuffleFacePage} />
      <Route path="/skill-map" component={SkillMapPage} />
      <Route path="/assignments" component={AssignmentsPage} />
      <Route path="/study" component={StudyPage} />
      <Route path="/synapse-tree" component={SynapseTreePage} />
      <Route path="/pickup-lists" component={PickupListPage} />
      <Route path="/csv-management" component={CsvManagementPage} />
      <Route path="/evaluation-workflow" component={EvaluationWorkflowPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  const sidebarStyle = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Router hook={useHashLocation}>
          <SidebarProvider style={sidebarStyle as React.CSSProperties}>
            <div className="flex h-screen w-full">
              <AppSidebar />
              <div className="flex flex-col flex-1 min-w-0">
                <header className="flex items-center h-12 px-4 border-b border-border shrink-0">
                  <SidebarTrigger data-testid="button-sidebar-toggle" />
                </header>
                <main className="flex-1 overflow-auto p-6">
                  <AppRoutes />
                </main>
              </div>
            </div>
          </SidebarProvider>
        </Router>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
