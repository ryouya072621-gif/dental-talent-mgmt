import { pgTable, text, serial, integer, boolean, date, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// チーム（法人 → チーム → 分院）
export const teams = pgTable("teams", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  leaderId: integer("leader_id"), // dentist ID
  notes: text("notes"),
});

export const insertTeamSchema = createInsertSchema(teams).omit({ id: true });
export type InsertTeam = z.infer<typeof insertTeamSchema>;
export type Team = typeof teams.$inferSelect;

// 拠点（クリニック）
export const clinics = pgTable("clinics", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  address: text("address"),
  phone: text("phone"),
  teamId: integer("team_id"),
});

export const insertClinicSchema = createInsertSchema(clinics).omit({ id: true });
export type InsertClinic = z.infer<typeof insertClinicSchema>;
export type Clinic = typeof clinics.$inferSelect;

// 歯科医師プロフィール
export const dentists = pgTable("dentists", {
  id: serial("id").primaryKey(),
  employeeId: text("employee_id").notNull(),
  lastName: text("last_name").notNull(),
  firstName: text("first_name").notNull(),
  lastNameKana: text("last_name_kana"),
  firstNameKana: text("first_name_kana"),
  photoUrl: text("photo_url"),
  email: text("email"),
  phone: text("phone"),
  birthDate: text("birth_date"),
  gender: text("gender"),
  hireDate: text("hire_date"),
  position: text("position"), // 院長, 副院長, 勤務医, 研修医
  employmentType: text("employment_type"), // 常勤, 非常勤
  clinicId: integer("clinic_id"),
  specialties: text("specialties").array(), // 一般歯科, 矯正, インプラント, etc.
  notes: text("notes"),
});

export const insertDentistSchema = createInsertSchema(dentists).omit({ id: true });
export type InsertDentist = z.infer<typeof insertDentistSchema>;
export type Dentist = typeof dentists.$inferSelect;

// スキル・資格
export const skills = pgTable("skills", {
  id: serial("id").primaryKey(),
  dentistId: integer("dentist_id").notNull(),
  category: text("category").notNull(), // 資格, 認定, スキル
  name: text("name").notNull(),
  level: integer("level"), // 1-5
  acquiredDate: text("acquired_date"),
  expiryDate: text("expiry_date"),
  certificateNumber: text("certificate_number"),
});

export const insertSkillSchema = createInsertSchema(skills).omit({ id: true });
export type InsertSkill = z.infer<typeof insertSkillSchema>;
export type Skill = typeof skills.$inferSelect;

// 人事評価
export const evaluations = pgTable("evaluations", {
  id: serial("id").primaryKey(),
  dentistId: integer("dentist_id").notNull(),
  period: text("period").notNull(), // 例: "2025年度上期"
  evaluatorName: text("evaluator_name"),
  // 評価項目（1-5）
  technicalScore: integer("technical_score"),
  patientCareScore: integer("patient_care_score"),
  teamworkScore: integer("teamwork_score"),
  leadershipScore: integer("leadership_score"),
  growthScore: integer("growth_score"),
  overallScore: integer("overall_score"),
  overallRank: text("overall_rank"), // S, A, B, C, D
  strengths: text("strengths"),
  improvements: text("improvements"),
  goals: text("goals"),
  evaluationDate: text("evaluation_date"),
  status: text("status"), // draft, self_eval, primary_eval, final_eval, completed
});

export const insertEvaluationSchema = createInsertSchema(evaluations).omit({ id: true });
export type InsertEvaluation = z.infer<typeof insertEvaluationSchema>;
export type Evaluation = typeof evaluations.$inferSelect;

// 配置・シフト
export const assignments = pgTable("assignments", {
  id: serial("id").primaryKey(),
  dentistId: integer("dentist_id").notNull(),
  clinicId: integer("clinic_id").notNull(),
  date: text("date").notNull(),
  shiftType: text("shift_type").notNull(), // 午前, 午後, 終日, 休み
  notes: text("notes"),
});

export const insertAssignmentSchema = createInsertSchema(assignments).omit({ id: true });
export type InsertAssignment = z.infer<typeof insertAssignmentSchema>;
export type Assignment = typeof assignments.$inferSelect;

// 勉強会
export const studySessions = pgTable("study_sessions", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  date: text("date").notNull(),
  location: text("location"),
  instructor: text("instructor"),
  maxParticipants: integer("max_participants"),
  category: text("category"), // 症例検討, 技術研修, 外部セミナー, etc.
});

export const insertStudySessionSchema = createInsertSchema(studySessions).omit({ id: true });
export type InsertStudySession = z.infer<typeof insertStudySessionSchema>;
export type StudySession = typeof studySessions.$inferSelect;

// 勉強会参加記録
export const studyParticipations = pgTable("study_participations", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull(),
  dentistId: integer("dentist_id").notNull(),
  attended: boolean("attended").default(false),
  testScore: integer("test_score"), // テストのスコア (0-100)
  testPassed: boolean("test_passed"),
  feedback: text("feedback"),
});

export const insertStudyParticipationSchema = createInsertSchema(studyParticipations).omit({ id: true });
export type InsertStudyParticipation = z.infer<typeof insertStudyParticipationSchema>;
export type StudyParticipation = typeof studyParticipations.$inferSelect;

// ピックアップリスト
export const pickupLists = pgTable("pickup_lists", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  createdAt: text("created_at").notNull(),
});

export const insertPickupListSchema = createInsertSchema(pickupLists).omit({ id: true });
export type InsertPickupList = z.infer<typeof insertPickupListSchema>;
export type PickupList = typeof pickupLists.$inferSelect;

// ピックアップリストメンバー
export const pickupListMembers = pgTable("pickup_list_members", {
  id: serial("id").primaryKey(),
  listId: integer("list_id").notNull(),
  dentistId: integer("dentist_id").notNull(),
});

export const insertPickupListMemberSchema = createInsertSchema(pickupListMembers).omit({ id: true });
export type InsertPickupListMember = z.infer<typeof insertPickupListMemberSchema>;
export type PickupListMember = typeof pickupListMembers.$inferSelect;

// 評価ワークフロー
export const evaluationWorkflows = pgTable("evaluation_workflows", {
  id: serial("id").primaryKey(),
  evaluationId: integer("evaluation_id").notNull(),
  phase: text("phase").notNull(), // self, primary, final
  status: text("status").notNull(), // pending, submitted, approved
  assigneeId: integer("assignee_id").notNull(),
  submittedAt: text("submitted_at"),
  comments: text("comments"),
});

export const insertEvaluationWorkflowSchema = createInsertSchema(evaluationWorkflows).omit({ id: true });
export type InsertEvaluationWorkflow = z.infer<typeof insertEvaluationWorkflowSchema>;
export type EvaluationWorkflow = typeof evaluationWorkflows.$inferSelect;
