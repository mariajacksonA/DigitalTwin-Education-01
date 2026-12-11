import { db, BADGE_DEFINITIONS, COMPETENCY_DEFINITIONS } from './db.ts';

export interface CompetencyScoreResult {
  competencyId: string;
  name: string;
  category: string;
  description: string;
  cam: number | null; // Academic Competency Average
  academicCourseCount: number;
  academicCourses: Array<{ courseId: string; code: string; name: string; score: number; term: string; grade: string }>;
  csm: number | null; // Skill Competency Mean
  skillEntryCount: number;
  skillEntries: Array<{ evidenceId: string; title: string; category: string; score: number; evaluatedAt: string; rationale: string }>;
  finalScore: number | null; // (CAM + CSM) / 2
  isAchieved: boolean; // finalScore >= 7.5
  status: 'Achieved' | 'Not Achieved' | 'Pending / Provisional';
  intensityLevel: 'Yellow' | 'Light Green' | 'Dark Green';
  intensityDescription: string;
}

export interface BadgeStatusResult {
  badgeId: string;
  name: string;
  title: string;
  description: string;
  iconName: string;
  badgeColor: string;
  requiredCompetencies: string[];
  status: 'Active' | 'Pending' | 'Locked';
  unmetCompetencies: Array<{ id: string; name: string; currentScore: number | null; reason: string }>;
  earnedAt: string | null;
  statusReason: string;
}

export interface StudentCompetencyProfile {
  studentId: string;
  studentName: string;
  studentIdNumber: string;
  department: string;
  programme: string;
  cohortYear: number;
  mentorName: string | null;
  mentorEmail: string | null;
  overallSummary: {
    totalCompetencies: number;
    achievedCount: number;
    pendingCount: number;
    notAchievedCount: number;
    validScoredCount: number;
    averageFinalScore: number | null;
    activeBadgesCount: number;
    totalEvidenceCount: number;
  };
  competencies: CompetencyScoreResult[];
  badges: BadgeStatusResult[];
}

/**
 * Calculates academic competency average (CAM) for a given student and competency.
 * Returns null if no valid mapped academic course scores exist.
 */
export function calculateCAM(studentId: string, competencyId: string): { cam: number | null; courses: Array<any> } {
  const rows = db.prepare(`
    SELECT
      c.id as courseId,
      c.code,
      c.name,
      s.score,
      s.grade,
      s.term,
      s.academic_year,
      s.provenance
    FROM academic_scores s
    JOIN courses c ON s.course_id = c.id
    JOIN course_competency_mappings m ON m.course_id = c.id
    WHERE s.student_id = ? AND m.competency_id = ?
  `).all(studentId, competencyId) as Array<{
    courseId: string;
    code: string;
    name: string;
    score: number;
    grade: string;
    term: string;
    academic_year: string;
    provenance: string;
  }>;

  if (!rows || rows.length === 0) {
    return { cam: null, courses: [] };
  }

  const sum = rows.reduce((acc, row) => acc + Number(row.score), 0);
  const average = Number((sum / rows.length).toFixed(2));
  return { cam: average, courses: rows };
}

/**
 * Calculates skill competency mean (CSM) for a given student and competency.
 * Only includes valid, approved, completed, AI-evaluated skill entries.
 * Returns null if count is 0.
 */
export function calculateCSM(studentId: string, competencyId: string): { csm: number | null; count: number; entries: Array<any> } {
  const rows = db.prepare(`
    SELECT
      e.id as evidenceId,
      e.title,
      e.category,
      ce.score,
      ce.evaluated_at as evaluatedAt,
      ce.rationale,
      ce.rubric_conceptual,
      ce.rubric_application,
      ce.rubric_reasoning,
      ce.rubric_problem_solving,
      ce.rubric_evidence_depth
    FROM competency_evaluations ce
    JOIN evidence_submissions e ON ce.evidence_id = e.id
    JOIN ai_interview_sessions s ON ce.session_id = s.id
    WHERE ce.student_id = ?
      AND ce.competency_id = ?
      AND ce.status = 'valid'
      AND s.status = 'completed'
      AND e.status IN ('Evaluated', 'Published')
  `).all(studentId, competencyId) as Array<{
    evidenceId: string;
    title: string;
    category: string;
    score: number;
    evaluatedAt: string;
    rationale: string;
    rubric_conceptual: number;
    rubric_application: number;
    rubric_reasoning: number;
    rubric_problem_solving: number;
    rubric_evidence_depth: number;
  }>;

  if (!rows || rows.length === 0) {
    return { csm: null, count: 0, entries: [] };
  }

  const sum = rows.reduce((acc, row) => acc + Number(row.score), 0);
  const average = Number((sum / rows.length).toFixed(2));
  return { csm: average, count: rows.length, entries: rows };
}

/**
 * Calculates intensity level based solely on count of valid evaluated skill entries.
 * 0–2 entries: Yellow — Limited Evidence
 * 3–4 entries: Light Green — Developing Evidence
 * 5+ entries: Dark Green — Strong Evidence
 */
export function calculateSkillIntensity(validSkillCount: number): {
  level: 'Yellow' | 'Light Green' | 'Dark Green';
  description: string;
} {
  if (validSkillCount >= 5) {
    return {
      level: 'Dark Green',
      description: 'Strong Evidence (5+ verified, evaluated submissions)'
    };
  } else if (validSkillCount >= 3) {
    return {
      level: 'Light Green',
      description: 'Developing Evidence (3–4 verified, evaluated submissions)'
    };
  } else {
    return {
      level: 'Yellow',
      description: 'Limited Evidence (0–2 verified, evaluated submissions)'
    };
  }
}

/**
 * Evaluates the full 20 competencies for a student according to the master rules:
 * - CAM = avg of valid mapped academic scores
 * - CSM = avg of valid evaluated skill scores
 * - Final score = (CAM + CSM) / 2 ONLY IF both are present; else NULL (Pending/Provisional).
 * - Achieved when final score >= 7.5.
 */
export function evaluateStudentCompetencies(studentId: string): CompetencyScoreResult[] {
  const allCompetencies = db.prepare(`SELECT * FROM competencies ORDER BY id ASC`).all() as Array<{
    id: string;
    name: string;
    category: string;
    description: string;
  }>;

  const thresholdSetting = db.prepare(`SELECT value FROM application_settings WHERE key = 'attainment_threshold'`).get() as { value: string } | undefined;
  const threshold = thresholdSetting ? parseFloat(thresholdSetting.value) : 7.5;

  const results: CompetencyScoreResult[] = [];

  for (const comp of allCompetencies) {
    const { cam, courses } = calculateCAM(studentId, comp.id);
    const { csm, count: skillCount, entries } = calculateCSM(studentId, comp.id);

    let finalScore: number | null = null;
    let status: 'Achieved' | 'Not Achieved' | 'Pending / Provisional' = 'Pending / Provisional';
    let isAchieved = false;

    if (cam !== null && csm !== null) {
      finalScore = Number(((cam + csm) / 2).toFixed(2));
      if (finalScore >= threshold) {
        isAchieved = true;
        status = 'Achieved';
      } else {
        isAchieved = false;
        status = 'Not Achieved';
      }
    } else {
      status = 'Pending / Provisional';
    }

    const intensity = calculateSkillIntensity(skillCount);

    results.push({
      competencyId: comp.id,
      name: comp.name,
      category: comp.category,
      description: comp.description,
      cam,
      academicCourseCount: courses.length,
      academicCourses: courses,
      csm,
      skillEntryCount: skillCount,
      skillEntries: entries,
      finalScore,
      isAchieved,
      status,
      intensityLevel: intensity.level,
      intensityDescription: intensity.description
    });
  }

  return results;
}

/**
 * Evaluates the 10 badges for a student.
 * Badge activation rules:
 * - Every required competency must have a valid final score of at least 7.5/10.
 * - If any required competency has missing CAM or CSM (i.e. final score is null), status is 'Pending'.
 * - If all required competencies have valid final scores, but at least one is < 7.5, status is 'Locked'.
 * - If all required competencies have valid final scores and ALL are >= 7.5, status is 'Active'.
 */
export function evaluateStudentBadges(
  studentId: string,
  competencyResults: CompetencyScoreResult[]
): BadgeStatusResult[] {
  const compMap = new Map<string, CompetencyScoreResult>();
  for (const c of competencyResults) {
    compMap.set(c.competencyId, c);
  }

  const badges = db.prepare(`SELECT * FROM badge_definitions ORDER BY id ASC`).all() as Array<{
    id: string;
    name: string;
    title: string;
    description: string;
    icon_name: string;
    badge_color: string;
  }>;

  const results: BadgeStatusResult[] = [];

  for (const b of badges) {
    const requirements = db.prepare(`
      SELECT competency_id FROM badge_competency_requirements WHERE badge_id = ? ORDER BY competency_id ASC
    `).all(b.id) as Array<{ competency_id: string }>;

    const requiredCompIds = requirements.map(r => r.competency_id);
    const unmet: Array<{ id: string; name: string; currentScore: number | null; reason: string }> = [];
    let hasPendingChannel = false;
    let hasFailingScore = false;

    for (const compId of requiredCompIds) {
      const comp = compMap.get(compId);
      if (!comp) {
        unmet.push({ id: compId, name: compId, currentScore: null, reason: 'Competency missing from system' });
        hasPendingChannel = true;
        continue;
      }

      if (comp.finalScore === null) {
        let reason = 'Incomplete channels';
        if (comp.cam === null && comp.csm === null) reason = 'Missing both academic and skill evidence';
        else if (comp.cam === null) reason = 'Awaiting mapped academic score';
        else if (comp.csm === null) reason = 'Awaiting verified, evaluated skill evidence';

        unmet.push({ id: comp.competencyId, name: comp.name, currentScore: null, reason });
        hasPendingChannel = true;
      } else if (comp.finalScore < 7.5) {
        unmet.push({
          id: comp.competencyId,
          name: comp.name,
          currentScore: comp.finalScore,
          reason: `Current score ${comp.finalScore.toFixed(2)}/10 is below required threshold 7.50`
        });
        hasFailingScore = true;
      }
    }

    let status: 'Active' | 'Pending' | 'Locked' = 'Locked';
    let statusReason = '';

    if (unmet.length === 0) {
      status = 'Active';
      statusReason = `All ${requiredCompIds.length} required competencies satisfied with valid final scores ≥ 7.50.`;
    } else if (hasPendingChannel) {
      status = 'Pending';
      statusReason = `${unmet.length} required competencies are still Pending / Provisional due to incomplete academic or skill evidence.`;
    } else {
      status = 'Locked';
      statusReason = `${unmet.length} required competencies currently score below the 7.50 achievement threshold.`;
    }

    // Check existing stored record for earned_at timestamp preservation
    const existing = db.prepare(`
      SELECT status, earned_at FROM student_badge_statuses WHERE student_id = ? AND badge_id = ?
    `).get(studentId, b.id) as { status: string; earned_at: string | null } | undefined;

    let earnedAt = existing?.earned_at || null;
    const now = new Date().toISOString();

    if (status === 'Active' && !earnedAt) {
      earnedAt = now;
    } else if (status !== 'Active') {
      earnedAt = null; // if score drops below 7.5, badge becomes inactive
    }

    results.push({
      badgeId: b.id,
      name: b.name,
      title: b.title,
      description: b.description,
      iconName: b.icon_name,
      badgeColor: b.badge_color,
      requiredCompetencies: requiredCompIds,
      status,
      unmetCompetencies: unmet,
      earnedAt,
      statusReason
    });
  }

  return results;
}

/**
 * Syncs and saves live snapshots and badge statuses to the database with audit reasons.
 */
export function recalculateAndPersistStudentProfile(
  studentId: string,
  reason: string,
  actorId: string = 'SYSTEM',
  actorRole: string = 'system'
): StudentCompetencyProfile {
  const student = db.prepare(`
    SELECT
      s.id as studentId,
      s.student_id_number,
      s.department,
      s.programme,
      s.cohort_year,
      u.name as studentName,
      u.email as studentEmail,
      m.id as mentorId,
      mu.name as mentorName,
      mu.email as mentorEmail
    FROM students s
    JOIN users u ON s.user_id = u.id
    LEFT JOIN mentors m ON s.mentor_id = m.id
    LEFT JOIN users mu ON m.user_id = mu.id
    WHERE s.id = ?
  `).get(studentId) as any;

  if (!student) {
    throw new Error(`Student ${studentId} not found`);
  }

  const competencies = evaluateStudentCompetencies(studentId);
  const badges = evaluateStudentBadges(studentId, competencies);
  const now = new Date().toISOString();

  // Database transaction for atomic snapshot and badge updates
  const updateTx = db.transaction(() => {
    // 1. Insert snapshot for each competency
    const insertSnapshot = db.prepare(`
      INSERT INTO competency_score_snapshots (
        id, student_id, competency_id, cam, csm, final_score, is_achieved, intensity_level, valid_skill_count, calculation_reason, timestamp
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const comp of competencies) {
      const snapId = `snap_${studentId}_${comp.competencyId}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      insertSnapshot.run(
        snapId,
        studentId,
        comp.competencyId,
        comp.cam,
        comp.csm,
        comp.finalScore,
        comp.isAchieved ? 1 : 0,
        comp.intensityLevel,
        comp.skillEntryCount,
        reason,
        now
      );
    }

    // 2. Upsert badge statuses
    const upsertBadge = db.prepare(`
      INSERT INTO student_badge_statuses (
        id, student_id, badge_id, status, unmet_competencies, earned_at, updated_at, status_reason
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(student_id, badge_id) DO UPDATE SET
        status = excluded.status,
        unmet_competencies = excluded.unmet_competencies,
        earned_at = excluded.earned_at,
        updated_at = excluded.updated_at,
        status_reason = excluded.status_reason
    `);

    for (const b of badges) {
      const statusId = `sbs_${studentId}_${b.badgeId}`;
      upsertBadge.run(
        statusId,
        studentId,
        b.badgeId,
        b.status,
        JSON.stringify(b.unmetCompetencies),
        b.earnedAt,
        now,
        b.statusReason
      );
    }

    // 3. Record Audit Log
    db.prepare(`
      INSERT INTO audit_logs (id, action_type, actor_id, actor_role, target_id, details, created_at)
      VALUES (?, 'SCORE_RECALCULATED', ?, ?, ?, ?, ?)
    `).run(
      `aud_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      actorId,
      actorRole,
      studentId,
      JSON.stringify({ reason, achievedCompetencies: competencies.filter(c => c.isAchieved).length, activeBadges: badges.filter(b => b.status === 'Active').length }),
      now
    );
  });

  updateTx();

  // Compute overall summary statistics without fabricating zero for pending competencies
  const validScored = competencies.filter(c => c.finalScore !== null);
  const avgFinalScore = validScored.length > 0
    ? Number((validScored.reduce((acc, c) => acc + (c.finalScore || 0), 0) / validScored.length).toFixed(2))
    : null;

  const totalEv = db.prepare(`SELECT count(*) as count FROM evidence_submissions WHERE student_id = ?`).get(studentId) as { count: number };

  return {
    studentId: student.studentId,
    studentName: student.studentName,
    studentIdNumber: student.student_id_number,
    department: student.department,
    programme: student.programme,
    cohortYear: student.cohort_year,
    mentorName: student.mentorName || null,
    mentorEmail: student.mentorEmail || null,
    overallSummary: {
      totalCompetencies: competencies.length,
      achievedCount: competencies.filter(c => c.isAchieved).length,
      pendingCount: competencies.filter(c => c.status === 'Pending / Provisional').length,
      notAchievedCount: competencies.filter(c => c.status === 'Not Achieved').length,
      validScoredCount: validScored.length,
      averageFinalScore: avgFinalScore,
      activeBadgesCount: badges.filter(b => b.status === 'Active').length,
      totalEvidenceCount: totalEv?.count || 0
    },
    competencies,
    badges
  };
}
