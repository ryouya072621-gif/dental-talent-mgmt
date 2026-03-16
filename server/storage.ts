import {
  Clinic, InsertClinic,
  Dentist, InsertDentist,
  Skill, InsertSkill,
  Evaluation, InsertEvaluation,
  Assignment, InsertAssignment,
  StudySession, InsertStudySession,
  StudyParticipation, InsertStudyParticipation,
  Team, InsertTeam,
  PickupList, InsertPickupList,
  PickupListMember, InsertPickupListMember,
  EvaluationWorkflow, InsertEvaluationWorkflow,
} from "@shared/schema";

export interface IStorage {
  // Teams
  getTeams(): Promise<Team[]>;
  getTeam(id: number): Promise<Team | undefined>;
  createTeam(team: InsertTeam): Promise<Team>;
  updateTeam(id: number, team: Partial<InsertTeam>): Promise<Team | undefined>;
  deleteTeam(id: number): Promise<boolean>;

  // Clinics
  getClinics(): Promise<Clinic[]>;
  getClinic(id: number): Promise<Clinic | undefined>;
  createClinic(clinic: InsertClinic): Promise<Clinic>;
  updateClinic(id: number, clinic: Partial<InsertClinic>): Promise<Clinic | undefined>;
  deleteClinic(id: number): Promise<boolean>;

  // Dentists
  getDentists(): Promise<Dentist[]>;
  getDentist(id: number): Promise<Dentist | undefined>;
  getDentistsByClinic(clinicId: number): Promise<Dentist[]>;
  createDentist(dentist: InsertDentist): Promise<Dentist>;
  updateDentist(id: number, dentist: Partial<InsertDentist>): Promise<Dentist | undefined>;
  deleteDentist(id: number): Promise<boolean>;

  // Skills
  getAllSkills(): Promise<Skill[]>;
  getSkillsByDentist(dentistId: number): Promise<Skill[]>;
  createSkill(skill: InsertSkill): Promise<Skill>;
  updateSkill(id: number, skill: Partial<InsertSkill>): Promise<Skill | undefined>;
  deleteSkill(id: number): Promise<boolean>;

  // Evaluations
  getAllEvaluations(): Promise<Evaluation[]>;
  getEvaluationsByDentist(dentistId: number): Promise<Evaluation[]>;
  createEvaluation(evaluation: InsertEvaluation): Promise<Evaluation>;
  updateEvaluation(id: number, evaluation: Partial<InsertEvaluation>): Promise<Evaluation | undefined>;
  deleteEvaluation(id: number): Promise<boolean>;

  // Assignments
  getAssignmentsByDate(date: string): Promise<Assignment[]>;
  getAssignmentsByDentist(dentistId: number): Promise<Assignment[]>;
  getAssignmentsByClinicAndDate(clinicId: number, date: string): Promise<Assignment[]>;
  createAssignment(assignment: InsertAssignment): Promise<Assignment>;
  updateAssignment(id: number, assignment: Partial<InsertAssignment>): Promise<Assignment | undefined>;
  deleteAssignment(id: number): Promise<boolean>;

  // Study Sessions
  getStudySessions(): Promise<StudySession[]>;
  getStudySession(id: number): Promise<StudySession | undefined>;
  createStudySession(session: InsertStudySession): Promise<StudySession>;
  updateStudySession(id: number, session: Partial<InsertStudySession>): Promise<StudySession | undefined>;
  deleteStudySession(id: number): Promise<boolean>;

  // Study Participations
  getParticipationsBySession(sessionId: number): Promise<StudyParticipation[]>;
  getParticipationsByDentist(dentistId: number): Promise<StudyParticipation[]>;
  createParticipation(participation: InsertStudyParticipation): Promise<StudyParticipation>;
  updateParticipation(id: number, participation: Partial<InsertStudyParticipation>): Promise<StudyParticipation | undefined>;
  deleteParticipation(id: number): Promise<boolean>;

  // Pickup Lists
  getPickupLists(): Promise<PickupList[]>;
  getPickupList(id: number): Promise<PickupList | undefined>;
  createPickupList(list: InsertPickupList): Promise<PickupList>;
  deletePickupList(id: number): Promise<boolean>;

  // Pickup List Members
  getPickupListMembers(listId: number): Promise<PickupListMember[]>;
  addPickupListMember(member: InsertPickupListMember): Promise<PickupListMember>;
  removePickupListMember(id: number): Promise<boolean>;

  // Evaluation Workflows
  getWorkflowsByEvaluation(evaluationId: number): Promise<EvaluationWorkflow[]>;
  getWorkflowsByAssignee(assigneeId: number): Promise<EvaluationWorkflow[]>;
  getAllWorkflows(): Promise<EvaluationWorkflow[]>;
  createWorkflow(workflow: InsertEvaluationWorkflow): Promise<EvaluationWorkflow>;
  updateWorkflow(id: number, workflow: Partial<InsertEvaluationWorkflow>): Promise<EvaluationWorkflow | undefined>;
}

export class MemStorage implements IStorage {
  private teams: Map<number, Team> = new Map();
  private clinics: Map<number, Clinic> = new Map();
  private dentists: Map<number, Dentist> = new Map();
  private skills: Map<number, Skill> = new Map();
  private evaluations: Map<number, Evaluation> = new Map();
  private assignments: Map<number, Assignment> = new Map();
  private studySessions: Map<number, StudySession> = new Map();
  private studyParticipations: Map<number, StudyParticipation> = new Map();
  private pickupLists: Map<number, PickupList> = new Map();
  private pickupListMembers: Map<number, PickupListMember> = new Map();
  private evaluationWorkflows: Map<number, EvaluationWorkflow> = new Map();
  private nextId: Record<string, number> = {
    teams: 1, clinics: 1, dentists: 1, skills: 1, evaluations: 1,
    assignments: 1, studySessions: 1, studyParticipations: 1,
    pickupLists: 1, pickupListMembers: 1, evaluationWorkflows: 1,
  };

  constructor() {
    this.seedData();
  }

  private seedData() {
    // Seed teams
    const teamData: InsertTeam[] = [
      { name: "愛知エリア", leaderId: 1, notes: "愛知県内の3拠点を統括" },
      { name: "関東エリア", leaderId: 7, notes: "千葉県内の2拠点を統括" },
    ];
    teamData.forEach(t => this.createTeam(t));

    // Seed clinics (with teamId)
    const clinicData: InsertClinic[] = [
      { name: "さくら歯科 春日井院", address: "愛知県春日井市篠木町8-8-1", phone: "0568-35-0001", teamId: 1 },
      { name: "さくら歯科 名駅院", address: "愛知県名古屋市中村区名駅3-1-1", phone: "052-551-0002", teamId: 1 },
      { name: "さくら歯科 日進院", address: "愛知県日進市栄1-1-1", phone: "0561-73-0003", teamId: 1 },
      { name: "さくら歯科 流山おおたかの森院", address: "千葉県流山市おおたかの森北1-1-1", phone: "04-7156-0004", teamId: 2 },
      { name: "さくら歯科 松戸院", address: "千葉県松戸市松戸1228-1", phone: "047-330-0005", teamId: 2 },
    ];
    clinicData.forEach(c => this.createClinic(c));

    // Seed dentists
    const dentistData: InsertDentist[] = [
      { employeeId: "D001", lastName: "黒瀬", firstName: "基尋", lastNameKana: "クロセ", firstNameKana: "モトヒロ", position: "理事長", employmentType: "常勤", clinicId: 1, specialties: ["一般歯科", "インプラント", "経営"], hireDate: "2005-04-01", gender: "男性", birthDate: "1975-03-15" },
      { employeeId: "D002", lastName: "田中", firstName: "健一", lastNameKana: "タナカ", firstNameKana: "ケンイチ", position: "院長", employmentType: "常勤", clinicId: 1, specialties: ["一般歯科", "矯正歯科"], hireDate: "2010-04-01", gender: "男性", birthDate: "1980-07-22" },
      { employeeId: "D003", lastName: "佐藤", firstName: "美咲", lastNameKana: "サトウ", firstNameKana: "ミサキ", position: "副院長", employmentType: "常勤", clinicId: 2, specialties: ["一般歯科", "審美歯科", "ホワイトニング"], hireDate: "2012-10-01", gender: "女性", birthDate: "1985-11-03" },
      { employeeId: "D004", lastName: "鈴木", firstName: "大輔", lastNameKana: "スズキ", firstNameKana: "ダイスケ", position: "院長", employmentType: "常勤", clinicId: 2, specialties: ["一般歯科", "口腔外科", "インプラント"], hireDate: "2008-04-01", gender: "男性", birthDate: "1978-01-30" },
      { employeeId: "D005", lastName: "山田", firstName: "花子", lastNameKana: "ヤマダ", firstNameKana: "ハナコ", position: "勤務医", employmentType: "常勤", clinicId: 3, specialties: ["一般歯科", "小児歯科"], hireDate: "2018-04-01", gender: "女性", birthDate: "1990-05-12" },
      { employeeId: "D006", lastName: "伊藤", firstName: "雄太", lastNameKana: "イトウ", firstNameKana: "ユウタ", position: "勤務医", employmentType: "常勤", clinicId: 3, specialties: ["一般歯科", "歯周病"], hireDate: "2019-04-01", gender: "男性", birthDate: "1992-09-08" },
      { employeeId: "D007", lastName: "高橋", firstName: "真理", lastNameKana: "タカハシ", firstNameKana: "マリ", position: "院長", employmentType: "常勤", clinicId: 4, specialties: ["一般歯科", "矯正歯科", "小児歯科"], hireDate: "2015-04-01", gender: "女性", birthDate: "1983-12-20" },
      { employeeId: "D008", lastName: "渡辺", firstName: "翔太", lastNameKana: "ワタナベ", firstNameKana: "ショウタ", position: "勤務医", employmentType: "非常勤", clinicId: 1, specialties: ["口腔外科", "インプラント"], hireDate: "2020-10-01", gender: "男性", birthDate: "1988-04-17" },
      { employeeId: "D009", lastName: "中村", firstName: "優子", lastNameKana: "ナカムラ", firstNameKana: "ユウコ", position: "勤務医", employmentType: "常勤", clinicId: 5, specialties: ["一般歯科", "予防歯科"], hireDate: "2021-04-01", gender: "女性", birthDate: "1993-08-25" },
      { employeeId: "D010", lastName: "小林", firstName: "拓也", lastNameKana: "コバヤシ", firstNameKana: "タクヤ", position: "研修医", employmentType: "常勤", clinicId: 1, specialties: ["一般歯科"], hireDate: "2025-04-01", gender: "男性", birthDate: "1999-02-14" },
      { employeeId: "D011", lastName: "加藤", firstName: "直樹", lastNameKana: "カトウ", firstNameKana: "ナオキ", position: "院長", employmentType: "常勤", clinicId: 5, specialties: ["一般歯科", "歯内療法", "審美歯科"], hireDate: "2013-04-01", gender: "男性", birthDate: "1982-06-10" },
      { employeeId: "D012", lastName: "松本", firstName: "あやか", lastNameKana: "マツモト", firstNameKana: "アヤカ", position: "勤務医", employmentType: "非常勤", clinicId: 4, specialties: ["矯正歯科"], hireDate: "2022-04-01", gender: "女性", birthDate: "1991-10-05" },
    ];
    dentistData.forEach(d => this.createDentist(d));

    // Seed skills
    const skillData: InsertSkill[] = [
      { dentistId: 1, category: "資格", name: "歯科医師免許", acquiredDate: "2000-04-01" },
      { dentistId: 1, category: "認定", name: "日本口腔インプラント学会 専門医", acquiredDate: "2010-06-01", expiryDate: "2027-06-01" },
      { dentistId: 1, category: "スキル", name: "CR", level: 5 },
      { dentistId: 1, category: "スキル", name: "根管治療", level: 4 },
      { dentistId: 1, category: "スキル", name: "抜歯", level: 5 },
      { dentistId: 1, category: "スキル", name: "インプラント", level: 5 },
      { dentistId: 1, category: "スキル", name: "矯正", level: 2 },
      { dentistId: 1, category: "スキル", name: "審美", level: 4 },
      { dentistId: 1, category: "スキル", name: "小児", level: 3 },
      { dentistId: 1, category: "スキル", name: "歯周外科", level: 4 },
      { dentistId: 1, category: "スキル", name: "義歯", level: 4 },
      { dentistId: 1, category: "スキル", name: "予防", level: 3 },
      { dentistId: 2, category: "資格", name: "歯科医師免許", acquiredDate: "2005-04-01" },
      { dentistId: 2, category: "認定", name: "日本矯正歯科学会 認定医", acquiredDate: "2015-04-01", expiryDate: "2028-04-01" },
      { dentistId: 2, category: "スキル", name: "CR", level: 4 },
      { dentistId: 2, category: "スキル", name: "根管治療", level: 4 },
      { dentistId: 2, category: "スキル", name: "抜歯", level: 3 },
      { dentistId: 2, category: "スキル", name: "インプラント", level: 3 },
      { dentistId: 2, category: "スキル", name: "矯正", level: 5 },
      { dentistId: 2, category: "スキル", name: "審美", level: 3 },
      { dentistId: 2, category: "スキル", name: "小児", level: 3 },
      { dentistId: 2, category: "スキル", name: "歯周外科", level: 2 },
      { dentistId: 2, category: "スキル", name: "義歯", level: 3 },
      { dentistId: 2, category: "スキル", name: "予防", level: 3 },
      { dentistId: 3, category: "資格", name: "歯科医師免許", acquiredDate: "2010-04-01" },
      { dentistId: 3, category: "認定", name: "日本審美歯科学会 認定医", acquiredDate: "2018-06-01", expiryDate: "2026-06-01" },
      { dentistId: 3, category: "スキル", name: "CR", level: 5 },
      { dentistId: 3, category: "スキル", name: "根管治療", level: 4 },
      { dentistId: 3, category: "スキル", name: "抜歯", level: 3 },
      { dentistId: 3, category: "スキル", name: "インプラント", level: 2 },
      { dentistId: 3, category: "スキル", name: "矯正", level: 2 },
      { dentistId: 3, category: "スキル", name: "審美", level: 5 },
      { dentistId: 3, category: "スキル", name: "小児", level: 3 },
      { dentistId: 3, category: "スキル", name: "歯周外科", level: 3 },
      { dentistId: 3, category: "スキル", name: "義歯", level: 3 },
      { dentistId: 3, category: "スキル", name: "予防", level: 4 },
      { dentistId: 4, category: "資格", name: "歯科医師免許", acquiredDate: "2003-04-01" },
      { dentistId: 4, category: "認定", name: "日本口腔外科学会 認定医", acquiredDate: "2012-04-01", expiryDate: "2027-04-01" },
      { dentistId: 4, category: "スキル", name: "CR", level: 4 },
      { dentistId: 4, category: "スキル", name: "根管治療", level: 3 },
      { dentistId: 4, category: "スキル", name: "抜歯", level: 5 },
      { dentistId: 4, category: "スキル", name: "インプラント", level: 5 },
      { dentistId: 4, category: "スキル", name: "矯正", level: 1 },
      { dentistId: 4, category: "スキル", name: "審美", level: 3 },
      { dentistId: 4, category: "スキル", name: "小児", level: 2 },
      { dentistId: 4, category: "スキル", name: "歯周外科", level: 5 },
      { dentistId: 4, category: "スキル", name: "義歯", level: 3 },
      { dentistId: 4, category: "スキル", name: "予防", level: 2 },
      { dentistId: 5, category: "資格", name: "歯科医師免許", acquiredDate: "2015-04-01" },
      { dentistId: 5, category: "スキル", name: "CR", level: 3 },
      { dentistId: 5, category: "スキル", name: "根管治療", level: 3 },
      { dentistId: 5, category: "スキル", name: "抜歯", level: 2 },
      { dentistId: 5, category: "スキル", name: "インプラント", level: 1 },
      { dentistId: 5, category: "スキル", name: "矯正", level: 2 },
      { dentistId: 5, category: "スキル", name: "審美", level: 2 },
      { dentistId: 5, category: "スキル", name: "小児", level: 5 },
      { dentistId: 5, category: "スキル", name: "歯周外科", level: 1 },
      { dentistId: 5, category: "スキル", name: "義歯", level: 2 },
      { dentistId: 5, category: "スキル", name: "予防", level: 4 },
      { dentistId: 6, category: "資格", name: "歯科医師免許", acquiredDate: "2017-04-01" },
      { dentistId: 6, category: "認定", name: "日本歯周病学会 認定医", acquiredDate: "2023-06-01", expiryDate: "2028-06-01" },
      { dentistId: 6, category: "スキル", name: "CR", level: 3 },
      { dentistId: 6, category: "スキル", name: "根管治療", level: 3 },
      { dentistId: 6, category: "スキル", name: "抜歯", level: 3 },
      { dentistId: 6, category: "スキル", name: "インプラント", level: 2 },
      { dentistId: 6, category: "スキル", name: "矯正", level: 1 },
      { dentistId: 6, category: "スキル", name: "審美", level: 2 },
      { dentistId: 6, category: "スキル", name: "小児", level: 2 },
      { dentistId: 6, category: "スキル", name: "歯周外科", level: 4 },
      { dentistId: 6, category: "スキル", name: "義歯", level: 3 },
      { dentistId: 6, category: "スキル", name: "予防", level: 3 },
      { dentistId: 7, category: "資格", name: "歯科医師免許", acquiredDate: "2008-04-01" },
      { dentistId: 7, category: "認定", name: "日本矯正歯科学会 認定医", acquiredDate: "2016-04-01", expiryDate: "2026-04-01" },
      { dentistId: 7, category: "スキル", name: "CR", level: 4 },
      { dentistId: 7, category: "スキル", name: "根管治療", level: 3 },
      { dentistId: 7, category: "スキル", name: "抜歯", level: 3 },
      { dentistId: 7, category: "スキル", name: "インプラント", level: 2 },
      { dentistId: 7, category: "スキル", name: "矯正", level: 5 },
      { dentistId: 7, category: "スキル", name: "審美", level: 3 },
      { dentistId: 7, category: "スキル", name: "小児", level: 5 },
      { dentistId: 7, category: "スキル", name: "歯周外科", level: 2 },
      { dentistId: 7, category: "スキル", name: "義歯", level: 2 },
      { dentistId: 7, category: "スキル", name: "予防", level: 4 },
      { dentistId: 8, category: "資格", name: "歯科医師免許", acquiredDate: "2013-04-01" },
      { dentistId: 8, category: "スキル", name: "CR", level: 3 },
      { dentistId: 8, category: "スキル", name: "根管治療", level: 3 },
      { dentistId: 8, category: "スキル", name: "抜歯", level: 5 },
      { dentistId: 8, category: "スキル", name: "インプラント", level: 4 },
      { dentistId: 8, category: "スキル", name: "矯正", level: 1 },
      { dentistId: 8, category: "スキル", name: "審美", level: 2 },
      { dentistId: 8, category: "スキル", name: "小児", level: 1 },
      { dentistId: 8, category: "スキル", name: "歯周外科", level: 4 },
      { dentistId: 8, category: "スキル", name: "義歯", level: 2 },
      { dentistId: 8, category: "スキル", name: "予防", level: 2 },
      { dentistId: 9, category: "資格", name: "歯科医師免許", acquiredDate: "2018-04-01" },
      { dentistId: 9, category: "スキル", name: "CR", level: 3 },
      { dentistId: 9, category: "スキル", name: "根管治療", level: 3 },
      { dentistId: 9, category: "スキル", name: "抜歯", level: 2 },
      { dentistId: 9, category: "スキル", name: "インプラント", level: 1 },
      { dentistId: 9, category: "スキル", name: "矯正", level: 1 },
      { dentistId: 9, category: "スキル", name: "審美", level: 2 },
      { dentistId: 9, category: "スキル", name: "小児", level: 3 },
      { dentistId: 9, category: "スキル", name: "歯周外科", level: 2 },
      { dentistId: 9, category: "スキル", name: "義歯", level: 2 },
      { dentistId: 9, category: "スキル", name: "予防", level: 5 },
      { dentistId: 10, category: "資格", name: "歯科医師免許", acquiredDate: "2025-04-01" },
      { dentistId: 10, category: "スキル", name: "CR", level: 2 },
      { dentistId: 10, category: "スキル", name: "根管治療", level: 1 },
      { dentistId: 10, category: "スキル", name: "抜歯", level: 1 },
      { dentistId: 10, category: "スキル", name: "インプラント", level: 1 },
      { dentistId: 10, category: "スキル", name: "矯正", level: 1 },
      { dentistId: 10, category: "スキル", name: "審美", level: 1 },
      { dentistId: 10, category: "スキル", name: "小児", level: 1 },
      { dentistId: 10, category: "スキル", name: "歯周外科", level: 1 },
      { dentistId: 10, category: "スキル", name: "義歯", level: 1 },
      { dentistId: 10, category: "スキル", name: "予防", level: 2 },
      { dentistId: 11, category: "資格", name: "歯科医師免許", acquiredDate: "2007-04-01" },
      { dentistId: 11, category: "認定", name: "日本歯内療法学会 専門医", acquiredDate: "2017-04-01", expiryDate: "2027-04-01" },
      { dentistId: 11, category: "スキル", name: "CR", level: 5 },
      { dentistId: 11, category: "スキル", name: "根管治療", level: 5 },
      { dentistId: 11, category: "スキル", name: "抜歯", level: 4 },
      { dentistId: 11, category: "スキル", name: "インプラント", level: 3 },
      { dentistId: 11, category: "スキル", name: "矯正", level: 1 },
      { dentistId: 11, category: "スキル", name: "審美", level: 4 },
      { dentistId: 11, category: "スキル", name: "小児", level: 3 },
      { dentistId: 11, category: "スキル", name: "歯周外科", level: 3 },
      { dentistId: 11, category: "スキル", name: "義歯", level: 4 },
      { dentistId: 11, category: "スキル", name: "予防", level: 3 },
      { dentistId: 12, category: "資格", name: "歯科医師免許", acquiredDate: "2016-04-01" },
      { dentistId: 12, category: "認定", name: "日本矯正歯科学会 認定医", acquiredDate: "2022-04-01", expiryDate: "2027-04-01" },
      { dentistId: 12, category: "スキル", name: "CR", level: 3 },
      { dentistId: 12, category: "スキル", name: "根管治療", level: 2 },
      { dentistId: 12, category: "スキル", name: "抜歯", level: 2 },
      { dentistId: 12, category: "スキル", name: "インプラント", level: 1 },
      { dentistId: 12, category: "スキル", name: "矯正", level: 4 },
      { dentistId: 12, category: "スキル", name: "審美", level: 3 },
      { dentistId: 12, category: "スキル", name: "小児", level: 3 },
      { dentistId: 12, category: "スキル", name: "歯周外科", level: 1 },
      { dentistId: 12, category: "スキル", name: "義歯", level: 2 },
      { dentistId: 12, category: "スキル", name: "予防", level: 3 },
    ];
    skillData.forEach(s => this.createSkill(s));

    // Seed evaluations (all with status: completed)
    const evalData: InsertEvaluation[] = [
      { dentistId: 1, period: "2025年度上期", evaluatorName: "外部理事", technicalScore: 5, patientCareScore: 4, teamworkScore: 5, leadershipScore: 5, growthScore: 3, overallScore: 5, overallRank: "S", strengths: "経営力と臨床力の両立。法人全体を牽引。", improvements: "後継者育成の仕組みづくり", goals: "次世代リーダーの選定と育成計画策定", evaluationDate: "2025-10-01", status: "completed" },
      { dentistId: 2, period: "2025年度上期", evaluatorName: "黒瀬基尋", technicalScore: 5, patientCareScore: 4, teamworkScore: 4, leadershipScore: 5, growthScore: 4, overallScore: 4, overallRank: "A", strengths: "矯正治療の技術が非常に高い。後輩指導にも積極的。", improvements: "訪問診療のスキルアップ", goals: "認定医の更新準備", evaluationDate: "2025-10-01", status: "completed" },
      { dentistId: 3, period: "2025年度上期", evaluatorName: "鈴木大輔", technicalScore: 5, patientCareScore: 5, teamworkScore: 5, leadershipScore: 4, growthScore: 5, overallScore: 5, overallRank: "S", strengths: "審美治療の技術が突出。患者満足度も最高レベル。", improvements: "マネジメントスキルの向上", goals: "副院長としてのリーダーシップ強化", evaluationDate: "2025-10-01", status: "completed" },
      { dentistId: 4, period: "2025年度上期", evaluatorName: "黒瀬基尋", technicalScore: 5, patientCareScore: 4, teamworkScore: 3, leadershipScore: 5, growthScore: 3, overallScore: 4, overallRank: "A", strengths: "口腔外科の高い技術力。インプラント症例数トップ。", improvements: "チームコミュニケーション", goals: "若手医師へのインプラント技術指導", evaluationDate: "2025-10-01", status: "completed" },
      { dentistId: 5, period: "2025年度上期", evaluatorName: "高橋真理", technicalScore: 3, patientCareScore: 4, teamworkScore: 4, leadershipScore: 3, growthScore: 4, overallScore: 4, overallRank: "B", strengths: "子供への対応が上手。保護者からの信頼も厚い。", improvements: "自費治療の提案力", goals: "小児歯科の認定医取得を目指す", evaluationDate: "2025-10-01", status: "completed" },
      { dentistId: 6, period: "2025年度上期", evaluatorName: "田中健一", technicalScore: 3, patientCareScore: 3, teamworkScore: 3, leadershipScore: 2, growthScore: 4, overallScore: 3, overallRank: "B", strengths: "歯周病治療の知識が豊富。", improvements: "治療スピードの向上", goals: "歯周外科手術の独立実施", evaluationDate: "2025-10-01", status: "completed" },
      { dentistId: 7, period: "2025年度上期", evaluatorName: "黒瀬基尋", technicalScore: 4, patientCareScore: 5, teamworkScore: 5, leadershipScore: 5, growthScore: 4, overallScore: 5, overallRank: "S", strengths: "院全体のマネジメントが非常に優秀。患者リピート率が高い。", improvements: "自費診療の拡大", goals: "流山院の売上目標達成", evaluationDate: "2025-10-01", status: "completed" },
      { dentistId: 8, period: "2025年度上期", evaluatorName: "田中健一", technicalScore: 4, patientCareScore: 3, teamworkScore: 3, leadershipScore: 2, growthScore: 3, overallScore: 3, overallRank: "B", strengths: "外科的手技が丁寧で確実。", improvements: "コミュニケーションスキル", goals: "常勤への転換を検討", evaluationDate: "2025-10-01", status: "completed" },
      { dentistId: 9, period: "2025年度上期", evaluatorName: "加藤直樹", technicalScore: 3, patientCareScore: 4, teamworkScore: 4, leadershipScore: 2, growthScore: 5, overallScore: 3, overallRank: "B", strengths: "予防プログラムの企画力が高い。", improvements: "治療技術の幅を広げる", goals: "予防歯科の専門資格取得", evaluationDate: "2025-10-01", status: "completed" },
      { dentistId: 10, period: "2025年度上期", evaluatorName: "田中健一", technicalScore: 2, patientCareScore: 3, teamworkScore: 4, leadershipScore: 2, growthScore: 5, overallScore: 3, overallRank: "C", strengths: "学習意欲が非常に高い。真面目な姿勢。", improvements: "臨床技術の基礎固め", goals: "基本的な処置を一人で完遂できるレベルへ", evaluationDate: "2025-10-01", status: "completed" },
      { dentistId: 11, period: "2025年度上期", evaluatorName: "黒瀬基尋", technicalScore: 5, patientCareScore: 4, teamworkScore: 4, leadershipScore: 4, growthScore: 3, overallScore: 4, overallRank: "A", strengths: "歯内療法の技術が卓越。難症例も安定した結果。", improvements: "後輩の指導時間の確保", goals: "松戸院の収益改善", evaluationDate: "2025-10-01", status: "completed" },
      { dentistId: 12, period: "2025年度上期", evaluatorName: "高橋真理", technicalScore: 3, patientCareScore: 4, teamworkScore: 4, leadershipScore: 2, growthScore: 4, overallScore: 3, overallRank: "B", strengths: "矯正治療に真摯に取り組む。患者対応が丁寧。", improvements: "治療計画の立案スピード", goals: "難症例の矯正治療にチャレンジ", evaluationDate: "2025-10-01", status: "completed" },
    ];
    evalData.forEach(e => this.createEvaluation(e));

    // Seed workflows for completed evaluations
    for (let evalId = 1; evalId <= 12; evalId++) {
      const dentist = Array.from(this.dentists.values()).find(d => d.id === evalId);
      if (!dentist) continue;
      // Find clinic's 院長
      const clinicDentists = Array.from(this.dentists.values()).filter(d => d.clinicId === dentist.clinicId);
      const director = clinicDentists.find(d => d.position === "院長") || dentist;
      this.createWorkflow({ evaluationId: evalId, phase: "self", status: "approved", assigneeId: evalId, submittedAt: "2025-09-15", comments: "" });
      this.createWorkflow({ evaluationId: evalId, phase: "primary", status: "approved", assigneeId: director.id, submittedAt: "2025-09-25", comments: "" });
      this.createWorkflow({ evaluationId: evalId, phase: "final", status: "approved", assigneeId: 1, submittedAt: "2025-10-01", comments: "" });
    }

    // Seed study sessions
    const sessionData: InsertStudySession[] = [
      { title: "インプラント症例検討会", description: "最新のインプラント症例を共有し、治療計画の立案スキルを向上させます。", date: "2026-03-20", location: "春日井院 研修室", instructor: "黒瀬基尋", maxParticipants: 20, category: "症例検討" },
      { title: "マウスピース矯正 基礎研修", description: "マウスピース矯正の基本的な適応症と治療の流れを学びます。", date: "2026-04-05", location: "名駅院 セミナールーム", instructor: "田中健一", maxParticipants: 15, category: "技術研修" },
      { title: "医療安全研修（必修）", description: "年次必修の医療安全研修。感染対策・医療事故防止について。", date: "2026-04-15", location: "オンライン", instructor: "外部講師", maxParticipants: 50, category: "必修研修" },
      { title: "審美歯科 セラミック治療 応用編", description: "ジルコニア・e.maxの使い分けと前歯部審美症例を学びます。", date: "2026-05-10", location: "名駅院 セミナールーム", instructor: "佐藤美咲", maxParticipants: 12, category: "技術研修" },
    ];
    sessionData.forEach(s => this.createStudySession(s));

    // Seed participations
    const participationData: InsertStudyParticipation[] = [
      { sessionId: 1, dentistId: 2, attended: true, testScore: 92, testPassed: true },
      { sessionId: 1, dentistId: 4, attended: true, testScore: 88, testPassed: true },
      { sessionId: 1, dentistId: 8, attended: true, testScore: 95, testPassed: true },
      { sessionId: 1, dentistId: 10, attended: true, testScore: 70, testPassed: true },
      { sessionId: 2, dentistId: 5, attended: true, testScore: 85, testPassed: true },
      { sessionId: 2, dentistId: 6, attended: false },
      { sessionId: 2, dentistId: 10, attended: true, testScore: 60, testPassed: false },
      { sessionId: 3, dentistId: 1, attended: true, testScore: 100, testPassed: true },
      { sessionId: 3, dentistId: 2, attended: true, testScore: 95, testPassed: true },
      { sessionId: 3, dentistId: 3, attended: true, testScore: 98, testPassed: true },
      { sessionId: 3, dentistId: 4, attended: true, testScore: 90, testPassed: true },
      { sessionId: 3, dentistId: 5, attended: true, testScore: 88, testPassed: true },
      { sessionId: 3, dentistId: 6, attended: false },
      { sessionId: 3, dentistId: 7, attended: true, testScore: 92, testPassed: true },
    ];
    participationData.forEach(p => this.createParticipation(p));

    // Seed a pickup list
    this.createPickupList({ name: "次期リーダー候補", createdAt: "2025-10-01" });
    this.addPickupListMember({ listId: 1, dentistId: 2 });
    this.addPickupListMember({ listId: 1, dentistId: 3 });
    this.addPickupListMember({ listId: 1, dentistId: 7 });
  }

  // Teams
  async getTeams(): Promise<Team[]> { return Array.from(this.teams.values()); }
  async getTeam(id: number): Promise<Team | undefined> { return this.teams.get(id); }
  async createTeam(team: InsertTeam): Promise<Team> {
    const id = this.nextId.teams++;
    const newTeam = { id, ...team } as Team;
    this.teams.set(id, newTeam);
    return newTeam;
  }
  async updateTeam(id: number, team: Partial<InsertTeam>): Promise<Team | undefined> {
    const existing = this.teams.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...team };
    this.teams.set(id, updated);
    return updated;
  }
  async deleteTeam(id: number): Promise<boolean> { return this.teams.delete(id); }

  // Clinics
  async getClinics(): Promise<Clinic[]> { return Array.from(this.clinics.values()); }
  async getClinic(id: number): Promise<Clinic | undefined> { return this.clinics.get(id); }
  async createClinic(clinic: InsertClinic): Promise<Clinic> {
    const id = this.nextId.clinics++;
    const newClinic = { id, ...clinic } as Clinic;
    this.clinics.set(id, newClinic);
    return newClinic;
  }
  async updateClinic(id: number, clinic: Partial<InsertClinic>): Promise<Clinic | undefined> {
    const existing = this.clinics.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...clinic };
    this.clinics.set(id, updated);
    return updated;
  }
  async deleteClinic(id: number): Promise<boolean> { return this.clinics.delete(id); }

  // Dentists
  async getDentists(): Promise<Dentist[]> { return Array.from(this.dentists.values()); }
  async getDentist(id: number): Promise<Dentist | undefined> { return this.dentists.get(id); }
  async getDentistsByClinic(clinicId: number): Promise<Dentist[]> {
    return Array.from(this.dentists.values()).filter(d => d.clinicId === clinicId);
  }
  async createDentist(dentist: InsertDentist): Promise<Dentist> {
    const id = this.nextId.dentists++;
    const newDentist = { id, ...dentist } as Dentist;
    this.dentists.set(id, newDentist);
    return newDentist;
  }
  async updateDentist(id: number, dentist: Partial<InsertDentist>): Promise<Dentist | undefined> {
    const existing = this.dentists.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...dentist };
    this.dentists.set(id, updated);
    return updated;
  }
  async deleteDentist(id: number): Promise<boolean> { return this.dentists.delete(id); }

  // Skills
  async getAllSkills(): Promise<Skill[]> { return Array.from(this.skills.values()); }
  async getSkillsByDentist(dentistId: number): Promise<Skill[]> {
    return Array.from(this.skills.values()).filter(s => s.dentistId === dentistId);
  }
  async createSkill(skill: InsertSkill): Promise<Skill> {
    const id = this.nextId.skills++;
    const newSkill = { id, ...skill } as Skill;
    this.skills.set(id, newSkill);
    return newSkill;
  }
  async updateSkill(id: number, skill: Partial<InsertSkill>): Promise<Skill | undefined> {
    const existing = this.skills.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...skill };
    this.skills.set(id, updated);
    return updated;
  }
  async deleteSkill(id: number): Promise<boolean> { return this.skills.delete(id); }

  // Evaluations
  async getAllEvaluations(): Promise<Evaluation[]> { return Array.from(this.evaluations.values()); }
  async getEvaluationsByDentist(dentistId: number): Promise<Evaluation[]> {
    return Array.from(this.evaluations.values()).filter(e => e.dentistId === dentistId);
  }
  async createEvaluation(evaluation: InsertEvaluation): Promise<Evaluation> {
    const id = this.nextId.evaluations++;
    const newEval = { id, ...evaluation } as Evaluation;
    this.evaluations.set(id, newEval);
    return newEval;
  }
  async updateEvaluation(id: number, evaluation: Partial<InsertEvaluation>): Promise<Evaluation | undefined> {
    const existing = this.evaluations.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...evaluation };
    this.evaluations.set(id, updated);
    return updated;
  }
  async deleteEvaluation(id: number): Promise<boolean> { return this.evaluations.delete(id); }

  // Assignments
  async getAssignmentsByDate(date: string): Promise<Assignment[]> {
    return Array.from(this.assignments.values()).filter(a => a.date === date);
  }
  async getAssignmentsByDentist(dentistId: number): Promise<Assignment[]> {
    return Array.from(this.assignments.values()).filter(a => a.dentistId === dentistId);
  }
  async getAssignmentsByClinicAndDate(clinicId: number, date: string): Promise<Assignment[]> {
    return Array.from(this.assignments.values()).filter(a => a.clinicId === clinicId && a.date === date);
  }
  async createAssignment(assignment: InsertAssignment): Promise<Assignment> {
    const id = this.nextId.assignments++;
    const newAssignment = { id, ...assignment } as Assignment;
    this.assignments.set(id, newAssignment);
    return newAssignment;
  }
  async updateAssignment(id: number, assignment: Partial<InsertAssignment>): Promise<Assignment | undefined> {
    const existing = this.assignments.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...assignment };
    this.assignments.set(id, updated);
    return updated;
  }
  async deleteAssignment(id: number): Promise<boolean> { return this.assignments.delete(id); }

  // Study Sessions
  async getStudySessions(): Promise<StudySession[]> { return Array.from(this.studySessions.values()); }
  async getStudySession(id: number): Promise<StudySession | undefined> { return this.studySessions.get(id); }
  async createStudySession(session: InsertStudySession): Promise<StudySession> {
    const id = this.nextId.studySessions++;
    const newSession = { id, ...session } as StudySession;
    this.studySessions.set(id, newSession);
    return newSession;
  }
  async updateStudySession(id: number, session: Partial<InsertStudySession>): Promise<StudySession | undefined> {
    const existing = this.studySessions.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...session };
    this.studySessions.set(id, updated);
    return updated;
  }
  async deleteStudySession(id: number): Promise<boolean> { return this.studySessions.delete(id); }

  // Study Participations
  async getParticipationsBySession(sessionId: number): Promise<StudyParticipation[]> {
    return Array.from(this.studyParticipations.values()).filter(p => p.sessionId === sessionId);
  }
  async getParticipationsByDentist(dentistId: number): Promise<StudyParticipation[]> {
    return Array.from(this.studyParticipations.values()).filter(p => p.dentistId === dentistId);
  }
  async createParticipation(participation: InsertStudyParticipation): Promise<StudyParticipation> {
    const id = this.nextId.studyParticipations++;
    const newParticipation = { id, ...participation } as StudyParticipation;
    this.studyParticipations.set(id, newParticipation);
    return newParticipation;
  }
  async updateParticipation(id: number, participation: Partial<InsertStudyParticipation>): Promise<StudyParticipation | undefined> {
    const existing = this.studyParticipations.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...participation };
    this.studyParticipations.set(id, updated);
    return updated;
  }
  async deleteParticipation(id: number): Promise<boolean> { return this.studyParticipations.delete(id); }

  // Pickup Lists
  async getPickupLists(): Promise<PickupList[]> { return Array.from(this.pickupLists.values()); }
  async getPickupList(id: number): Promise<PickupList | undefined> { return this.pickupLists.get(id); }
  async createPickupList(list: InsertPickupList): Promise<PickupList> {
    const id = this.nextId.pickupLists++;
    const newList = { id, ...list } as PickupList;
    this.pickupLists.set(id, newList);
    return newList;
  }
  async deletePickupList(id: number): Promise<boolean> {
    // Also delete members
    Array.from(this.pickupListMembers.values())
      .filter(m => m.listId === id)
      .forEach(m => this.pickupListMembers.delete(m.id));
    return this.pickupLists.delete(id);
  }

  // Pickup List Members
  async getPickupListMembers(listId: number): Promise<PickupListMember[]> {
    return Array.from(this.pickupListMembers.values()).filter(m => m.listId === listId);
  }
  async addPickupListMember(member: InsertPickupListMember): Promise<PickupListMember> {
    const id = this.nextId.pickupListMembers++;
    const newMember = { id, ...member } as PickupListMember;
    this.pickupListMembers.set(id, newMember);
    return newMember;
  }
  async removePickupListMember(id: number): Promise<boolean> { return this.pickupListMembers.delete(id); }

  // Evaluation Workflows
  async getWorkflowsByEvaluation(evaluationId: number): Promise<EvaluationWorkflow[]> {
    return Array.from(this.evaluationWorkflows.values()).filter(w => w.evaluationId === evaluationId);
  }
  async getWorkflowsByAssignee(assigneeId: number): Promise<EvaluationWorkflow[]> {
    return Array.from(this.evaluationWorkflows.values()).filter(w => w.assigneeId === assigneeId);
  }
  async getAllWorkflows(): Promise<EvaluationWorkflow[]> {
    return Array.from(this.evaluationWorkflows.values());
  }
  async createWorkflow(workflow: InsertEvaluationWorkflow): Promise<EvaluationWorkflow> {
    const id = this.nextId.evaluationWorkflows++;
    const newWorkflow = { id, ...workflow } as EvaluationWorkflow;
    this.evaluationWorkflows.set(id, newWorkflow);
    return newWorkflow;
  }
  async updateWorkflow(id: number, workflow: Partial<InsertEvaluationWorkflow>): Promise<EvaluationWorkflow | undefined> {
    const existing = this.evaluationWorkflows.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...workflow };
    this.evaluationWorkflows.set(id, updated);
    return updated;
  }
}

export const storage = new MemStorage();
