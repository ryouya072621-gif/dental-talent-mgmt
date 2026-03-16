import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";

export async function registerRoutes(server: Server, app: Express) {
  // ===== Teams =====
  app.get("/api/teams", async (_req, res) => {
    const teams = await storage.getTeams();
    res.json(teams);
  });

  app.get("/api/teams/:id", async (req, res) => {
    const team = await storage.getTeam(Number(req.params.id));
    if (!team) return res.status(404).json({ error: "Not found" });
    res.json(team);
  });

  app.post("/api/teams", async (req, res) => {
    const team = await storage.createTeam(req.body);
    res.status(201).json(team);
  });

  app.patch("/api/teams/:id", async (req, res) => {
    const team = await storage.updateTeam(Number(req.params.id), req.body);
    if (!team) return res.status(404).json({ error: "Not found" });
    res.json(team);
  });

  app.delete("/api/teams/:id", async (req, res) => {
    const deleted = await storage.deleteTeam(Number(req.params.id));
    if (!deleted) return res.status(404).json({ error: "Not found" });
    res.json({ success: true });
  });

  // ===== Clinics =====
  app.get("/api/clinics", async (_req, res) => {
    const clinics = await storage.getClinics();
    res.json(clinics);
  });

  app.get("/api/clinics/:id", async (req, res) => {
    const clinic = await storage.getClinic(Number(req.params.id));
    if (!clinic) return res.status(404).json({ error: "Not found" });
    res.json(clinic);
  });

  app.post("/api/clinics", async (req, res) => {
    const clinic = await storage.createClinic(req.body);
    res.status(201).json(clinic);
  });

  // ===== Dentists =====
  app.get("/api/dentists", async (_req, res) => {
    const dentists = await storage.getDentists();
    res.json(dentists);
  });

  app.get("/api/dentists/:id", async (req, res) => {
    const dentist = await storage.getDentist(Number(req.params.id));
    if (!dentist) return res.status(404).json({ error: "Not found" });
    res.json(dentist);
  });

  app.post("/api/dentists", async (req, res) => {
    const dentist = await storage.createDentist(req.body);
    res.status(201).json(dentist);
  });

  app.patch("/api/dentists/:id", async (req, res) => {
    const dentist = await storage.updateDentist(Number(req.params.id), req.body);
    if (!dentist) return res.status(404).json({ error: "Not found" });
    res.json(dentist);
  });

  app.delete("/api/dentists/:id", async (req, res) => {
    const deleted = await storage.deleteDentist(Number(req.params.id));
    if (!deleted) return res.status(404).json({ error: "Not found" });
    res.json({ success: true });
  });

  // Bulk import
  app.post("/api/dentists/import", async (req, res) => {
    const dentists = req.body as Array<any>;
    const results = [];
    for (const d of dentists) {
      try {
        const created = await storage.createDentist(d);
        results.push({ success: true, dentist: created });
      } catch (e: any) {
        results.push({ success: false, error: e.message, data: d });
      }
    }
    res.json({ imported: results.filter(r => r.success).length, failed: results.filter(r => !r.success).length, results });
  });

  // Export
  app.get("/api/dentists/export", async (_req, res) => {
    const dentists = await storage.getDentists();
    res.json(dentists);
  });

  // ===== Skills =====
  app.get("/api/skills", async (_req, res) => {
    const skills = await storage.getAllSkills();
    res.json(skills);
  });

  app.get("/api/dentists/:dentistId/skills", async (req, res) => {
    const skills = await storage.getSkillsByDentist(Number(req.params.dentistId));
    res.json(skills);
  });

  app.post("/api/skills", async (req, res) => {
    const skill = await storage.createSkill(req.body);
    res.status(201).json(skill);
  });

  app.patch("/api/skills/:id", async (req, res) => {
    const skill = await storage.updateSkill(Number(req.params.id), req.body);
    if (!skill) return res.status(404).json({ error: "Not found" });
    res.json(skill);
  });

  app.delete("/api/skills/:id", async (req, res) => {
    const deleted = await storage.deleteSkill(Number(req.params.id));
    if (!deleted) return res.status(404).json({ error: "Not found" });
    res.json({ success: true });
  });

  // ===== Evaluations =====
  app.get("/api/evaluations", async (_req, res) => {
    const evaluations = await storage.getAllEvaluations();
    res.json(evaluations);
  });

  app.get("/api/dentists/:dentistId/evaluations", async (req, res) => {
    const evaluations = await storage.getEvaluationsByDentist(Number(req.params.dentistId));
    res.json(evaluations);
  });

  app.post("/api/evaluations", async (req, res) => {
    const evaluation = await storage.createEvaluation(req.body);
    res.status(201).json(evaluation);
  });

  app.patch("/api/evaluations/:id", async (req, res) => {
    const evaluation = await storage.updateEvaluation(Number(req.params.id), req.body);
    if (!evaluation) return res.status(404).json({ error: "Not found" });
    res.json(evaluation);
  });

  app.delete("/api/evaluations/:id", async (req, res) => {
    const deleted = await storage.deleteEvaluation(Number(req.params.id));
    if (!deleted) return res.status(404).json({ error: "Not found" });
    res.json({ success: true });
  });

  // ===== Assignments =====
  app.get("/api/assignments", async (req, res) => {
    const { date, dentistId, clinicId } = req.query;
    if (clinicId && date) {
      const assignments = await storage.getAssignmentsByClinicAndDate(Number(clinicId), String(date));
      return res.json(assignments);
    }
    if (dentistId) {
      const assignments = await storage.getAssignmentsByDentist(Number(dentistId));
      return res.json(assignments);
    }
    if (date) {
      const assignments = await storage.getAssignmentsByDate(String(date));
      return res.json(assignments);
    }
    res.json([]);
  });

  app.post("/api/assignments", async (req, res) => {
    const assignment = await storage.createAssignment(req.body);
    res.status(201).json(assignment);
  });

  app.patch("/api/assignments/:id", async (req, res) => {
    const assignment = await storage.updateAssignment(Number(req.params.id), req.body);
    if (!assignment) return res.status(404).json({ error: "Not found" });
    res.json(assignment);
  });

  app.delete("/api/assignments/:id", async (req, res) => {
    const deleted = await storage.deleteAssignment(Number(req.params.id));
    if (!deleted) return res.status(404).json({ error: "Not found" });
    res.json({ success: true });
  });

  // ===== Study Sessions =====
  app.get("/api/study-sessions", async (_req, res) => {
    const sessions = await storage.getStudySessions();
    res.json(sessions);
  });

  app.get("/api/study-sessions/:id", async (req, res) => {
    const session = await storage.getStudySession(Number(req.params.id));
    if (!session) return res.status(404).json({ error: "Not found" });
    res.json(session);
  });

  app.post("/api/study-sessions", async (req, res) => {
    const session = await storage.createStudySession(req.body);
    res.status(201).json(session);
  });

  app.patch("/api/study-sessions/:id", async (req, res) => {
    const session = await storage.updateStudySession(Number(req.params.id), req.body);
    if (!session) return res.status(404).json({ error: "Not found" });
    res.json(session);
  });

  app.delete("/api/study-sessions/:id", async (req, res) => {
    const deleted = await storage.deleteStudySession(Number(req.params.id));
    if (!deleted) return res.status(404).json({ error: "Not found" });
    res.json({ success: true });
  });

  // ===== Study Participations =====
  app.get("/api/study-sessions/:sessionId/participations", async (req, res) => {
    const participations = await storage.getParticipationsBySession(Number(req.params.sessionId));
    res.json(participations);
  });

  app.get("/api/dentists/:dentistId/participations", async (req, res) => {
    const participations = await storage.getParticipationsByDentist(Number(req.params.dentistId));
    res.json(participations);
  });

  app.post("/api/participations", async (req, res) => {
    const participation = await storage.createParticipation(req.body);
    res.status(201).json(participation);
  });

  app.patch("/api/participations/:id", async (req, res) => {
    const participation = await storage.updateParticipation(Number(req.params.id), req.body);
    if (!participation) return res.status(404).json({ error: "Not found" });
    res.json(participation);
  });

  app.delete("/api/participations/:id", async (req, res) => {
    const deleted = await storage.deleteParticipation(Number(req.params.id));
    if (!deleted) return res.status(404).json({ error: "Not found" });
    res.json({ success: true });
  });

  // ===== Pickup Lists =====
  app.get("/api/pickup-lists", async (_req, res) => {
    const lists = await storage.getPickupLists();
    res.json(lists);
  });

  app.get("/api/pickup-lists/:id", async (req, res) => {
    const list = await storage.getPickupList(Number(req.params.id));
    if (!list) return res.status(404).json({ error: "Not found" });
    res.json(list);
  });

  app.post("/api/pickup-lists", async (req, res) => {
    const list = await storage.createPickupList(req.body);
    res.status(201).json(list);
  });

  app.delete("/api/pickup-lists/:id", async (req, res) => {
    const deleted = await storage.deletePickupList(Number(req.params.id));
    if (!deleted) return res.status(404).json({ error: "Not found" });
    res.json({ success: true });
  });

  // ===== Pickup List Members =====
  app.get("/api/pickup-lists/:listId/members", async (req, res) => {
    const members = await storage.getPickupListMembers(Number(req.params.listId));
    res.json(members);
  });

  app.post("/api/pickup-list-members", async (req, res) => {
    const member = await storage.addPickupListMember(req.body);
    res.status(201).json(member);
  });

  app.delete("/api/pickup-list-members/:id", async (req, res) => {
    const deleted = await storage.removePickupListMember(Number(req.params.id));
    if (!deleted) return res.status(404).json({ error: "Not found" });
    res.json({ success: true });
  });

  // ===== Evaluation Workflows =====
  app.get("/api/evaluation-workflows", async (_req, res) => {
    const workflows = await storage.getAllWorkflows();
    res.json(workflows);
  });

  app.get("/api/evaluations/:evaluationId/workflows", async (req, res) => {
    const workflows = await storage.getWorkflowsByEvaluation(Number(req.params.evaluationId));
    res.json(workflows);
  });

  app.get("/api/dentists/:assigneeId/workflows", async (req, res) => {
    const workflows = await storage.getWorkflowsByAssignee(Number(req.params.assigneeId));
    res.json(workflows);
  });

  app.post("/api/evaluation-workflows", async (req, res) => {
    const workflow = await storage.createWorkflow(req.body);
    res.status(201).json(workflow);
  });

  app.patch("/api/evaluation-workflows/:id", async (req, res) => {
    const workflow = await storage.updateWorkflow(Number(req.params.id), req.body);
    if (!workflow) return res.status(404).json({ error: "Not found" });
    res.json(workflow);
  });
}
