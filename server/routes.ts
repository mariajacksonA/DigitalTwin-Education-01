import express from 'express';
import type { Request, Response } from 'express';
import { db, COMPETENCY_DEFINITIONS, BADGE_DEFINITIONS } from './db.ts';
import {
  calculateCAM,
  calculateCSM,
  evaluateStudentCompetencies,
  evaluateStudentBadges,
  recalculateAndPersistStudentProfile
} from './calculations.ts';
import {
  generateInterviewQuestions,
  evaluateInterviewAnswers
} from './gemini.ts';
import { runAcceptanceTests } from './acceptance-tests.ts';
import { sendRealtimeNotification, notifyMentors } from './websocket.ts';

export const router = express.Router();

// Helper to get authenticated actor from headers or query
function getActor(req: Request) {
  const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'usr_std_arjun';
  const user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId) as any;
  if (!user) {
    return { id: 'usr_std_arjun', role: 'student', name: 'Arjun Sharma' };
  }
  return user;
}

// ==========================================
// 1. AUTH & USER PROFILES
// ==========================================
router.get('/auth/users', (req: Request, res: Response) => {
  try {
    const users = db.prepare(`
      SELECT u.*,
        s.id as studentId, s.student_id_number, s.mentor_id as studentMentorId,
        m.id as mentorId, m.faculty_id_number
      FROM users u
      LEFT JOIN students s ON s.user_id = u.id
      LEFT JOIN mentors m ON m.user_id = u.id
      ORDER BY u.role ASC, u.name ASC
    `).all();
    res.json({ success: true, data: users });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/auth/me', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    let details: any = { ...actor };

    if (actor.role === 'student') {
      const student = db.prepare(`
        SELECT s.*, m.id as mentor_id, mu.name as mentor_name
        FROM students s
        LEFT JOIN mentors m ON s.mentor_id = m.id
        LEFT JOIN users mu ON m.user_id = mu.id
        WHERE s.user_id = ?
      `).get(actor.id);
      details.student = student;
    } else if (actor.role === 'mentor') {
      const mentor = db.prepare(`SELECT * FROM mentors WHERE user_id = ?`).get(actor.id);
      details.mentor = mentor;
    }

    res.json({ success: true, data: details });
  } catch (err: any) {
  }
});

// Gmail Onboarding & Registration endpoint
router.post('/auth/onboard-gmail', (req: Request, res: Response) => {
  try {
    const {
      role,
      email,
      name,
      avatarUrl,
      studentIdNumber,
      department,
      programme,
      cohortYear,
      mentorId,
      facultyIdNumber,
      designation
    } = req.body;

    if (!email || !name || !role) {
      return res.status(400).json({ success: false, error: 'Role, Email, and Name are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    // Check if user already exists
    const existingUser = db.prepare(`SELECT * FROM users WHERE email = ?`).get(cleanEmail) as any;
    if (existingUser) {
      let student = null;
      let mentor = null;
      if (existingUser.role === 'student') {
        student = db.prepare(`SELECT * FROM students WHERE user_id = ?`).get(existingUser.id) as any;
      } else if (existingUser.role === 'mentor') {
        mentor = db.prepare(`SELECT * FROM mentors WHERE user_id = ?`).get(existingUser.id) as any;
      }
      return res.json({
        success: true,
        message: 'Welcome back! Logged in with existing Gmail account.',
        alreadyRegistered: true,
        data: {
          ...existingUser,
          studentId: student?.id,
          student_id_number: student?.student_id_number,
          mentorId: mentor?.id,
          faculty_id_number: mentor?.faculty_id_number
        }
      });
    }

    const now = new Date().toISOString();
    const baseClean = cleanEmail.split('@')[0].replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();

    if (role === 'student') {
      const generatedRoll = studentIdNumber?.trim().toUpperCase() || `CSE-2023-${Math.floor(1000 + Math.random() * 9000)}`;
      const cleanRoll = generatedRoll.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
      const userId = `usr_std_${cleanRoll}`;
      const studentId = `std_${cleanRoll}`;
      const token = `pub-${cleanRoll}-${Date.now().toString().slice(-4)}`;

      // Choose assigned mentor
      let assignedMentor = mentorId;
      if (!assignedMentor) {
        // Balance across existing mentors
        const firstMentor = db.prepare(`SELECT id FROM mentors ORDER BY id ASC LIMIT 1`).get() as any;
        assignedMentor = firstMentor?.id || 'mnt_ramesh';
      }

      const avatar = avatarUrl || `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150`;

      const studentOnboardTx = db.transaction(() => {
        db.prepare(`
          INSERT INTO users (id, email, name, role, avatar_url, created_at)
          VALUES (?, ?, ?, 'student', ?, ?)
        `).run(userId, cleanEmail, cleanName, avatar, now);

        db.prepare(`
          INSERT INTO students (id, user_id, student_id_number, department, programme, cohort_year, mentor_id, public_profile_enabled, public_share_token)
          VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
        `).run(
          studentId,
          userId,
          generatedRoll,
          department || 'Computer Science & Engineering',
          programme || 'B.Tech CSE',
          Number(cohortYear) || 2023,
          assignedMentor,
          token
        );

        db.prepare(`
          INSERT INTO public_profile_settings (student_id, is_public, show_badges, show_achieved_competencies, show_approved_evidence, show_project_links, last_updated)
          VALUES (?, 1, 1, 1, 1, 1, ?)
        `).run(studentId, now);

        db.prepare(`
          INSERT INTO audit_logs (id, action_type, actor_id, actor_role, target_id, details, created_at)
          VALUES (?, 'GMAIL_STUDENT_ONBOARDING', ?, 'student', ?, ?, ?)
        `).run(
          `aud_${Date.now()}_${userId}`,
          userId,
          studentId,
          JSON.stringify({ email: cleanEmail, name: cleanName, roll: generatedRoll, mentorId: assignedMentor }),
          now
        );
      });

      studentOnboardTx();

      // Recalculate baseline snapshot
      recalculateAndPersistStudentProfile(studentId, 'New Gmail Student Onboarding Baseline', userId, 'student');

      // Send welcome real-time notification
      sendRealtimeNotification({
        userId,
        type: 'SYSTEM',
        title: 'Welcome to CSE Student Competency Twin!',
        message: `Welcome, ${cleanName}! Your student profile has been calibrated with standard accredited competency baselines. You can now submit evidence and prepare for technical viva interviews.`,
        targetId: studentId
      });

      // Notify the assigned faculty mentor
      notifyMentors({
        mentorId: assignedMentor,
        type: 'SYSTEM',
        title: 'New Student Joined Cohort',
        message: `${cleanName} (${generatedRoll}) onboarded via Gmail and has been assigned to your faculty cohort.`,
        targetId: studentId
      });

      return res.json({
        success: true,
        message: `Welcome to CSE Student Competency Digital Twin, ${cleanName}! Registration successful.`,
        data: {
          id: userId,
          email: cleanEmail,
          name: cleanName,
          role: 'student',
          avatar_url: avatar,
          studentId,
          student_id_number: generatedRoll,
          studentMentorId: assignedMentor
        }
      });
    } else if (role === 'mentor') {
      const generatedFacId = facultyIdNumber?.trim().toUpperCase() || `FAC-CSE-${Math.floor(100 + Math.random() * 900)}`;
      const cleanFacId = generatedFacId.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
      const userId = `usr_mnt_${cleanFacId}`;
      const mentorIdRecord = `mnt_${cleanFacId}`;
      const avatar = avatarUrl || `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150`;

      const mentorOnboardTx = db.transaction(() => {
        db.prepare(`
          INSERT INTO users (id, email, name, role, avatar_url, created_at)
          VALUES (?, ?, ?, 'mentor', ?, ?)
        `).run(userId, cleanEmail, cleanName, avatar, now);

        db.prepare(`
          INSERT INTO mentors (id, user_id, faculty_id_number, department, designation)
          VALUES (?, ?, ?, ?, ?)
        `).run(
          mentorIdRecord,
          userId,
          generatedFacId,
          department || 'Computer Science & Engineering',
          designation || 'Assistant Professor'
        );

        db.prepare(`
          INSERT INTO audit_logs (id, action_type, actor_id, actor_role, target_id, details, created_at)
          VALUES (?, 'GMAIL_FACULTY_ONBOARDING', ?, 'mentor', ?, ?, ?)
        `).run(
          `aud_${Date.now()}_${userId}`,
          userId,
          mentorIdRecord,
          JSON.stringify({ email: cleanEmail, name: cleanName, facultyId: generatedFacId }),
          now
        );
      });

      mentorOnboardTx();

      // Send welcome real-time notification
      sendRealtimeNotification({
        userId,
        type: 'SYSTEM',
        title: 'Welcome Faculty Mentor!',
        message: `Welcome Prof. ${cleanName}! Your faculty workspace is provisioned. You can verify student artifacts, record course assessments, and mentor assigned cohorts.`,
        targetId: mentorIdRecord
      });

      return res.json({
        success: true,
        message: `Faculty mentor registration successful for Prof. ${cleanName}.`,
        data: {
          id: userId,
          email: cleanEmail,
          name: cleanName,
          role: 'mentor',
          avatar_url: avatar,
          mentorId: mentorIdRecord,
          faculty_id_number: generatedFacId
        }
      });
    } else {
      return res.status(400).json({ success: false, error: 'Invalid role for onboarding. Only student and mentor roles supported.' });
    }
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Notifications REST endpoints
router.get('/notifications', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    const notifications = db.prepare(`
      SELECT * FROM notifications
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 50
    `).all(actor.id) as any[];

    const unreadCountRow = db.prepare(`
      SELECT count(*) as count FROM notifications
      WHERE user_id = ? AND read = 0
    `).get(actor.id) as { count: number };

    res.json({
      success: true,
      data: notifications.map(n => ({
        id: n.id,
        userId: n.user_id,
        type: n.type,
        title: n.title,
        message: n.message,
        targetId: n.target_id,
        read: Boolean(n.read),
        createdAt: n.created_at
      })),
      unreadCount: unreadCountRow ? unreadCountRow.count : 0
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/notifications/:id/read', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    const notifId = req.params.id;
    db.prepare(`UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?`).run(notifId, actor.id);
    res.json({ success: true, message: 'Notification marked as read' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/notifications/read-all', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    db.prepare(`UPDATE notifications SET read = 1 WHERE user_id = ?`).run(actor.id);
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ==========================================
// 2. STUDENT DASHBOARD & COMPETENCIES
// ==========================================
router.get('/students/:id/profile', (req: Request, res: Response) => {
  try {
    const studentId = req.params.id;
    // Always trigger recalculation to ensure current live state
    const profile = recalculateAndPersistStudentProfile(studentId, 'Profile view refresh', 'USER', 'student');
    res.json({ success: true, data: profile });
  } catch (err: any) {
    res.status(404).json({ success: false, error: err.message });
  }
});

router.get('/students/:id/competencies/:compId', (req: Request, res: Response) => {
  try {
    const { id: studentId, compId } = req.params;

    const compDef = db.prepare(`SELECT * FROM competencies WHERE id = ?`).get(compId) as any;
    if (!compDef) {
      return res.status(404).json({ success: false, error: 'Competency not found' });
    }

    const { cam, courses } = calculateCAM(studentId, compId);
    const { csm, count: skillCount, entries } = calculateCSM(studentId, compId);

    const thresholdSetting = db.prepare(`SELECT value FROM application_settings WHERE key = 'attainment_threshold'`).get() as any;
    const threshold = thresholdSetting ? parseFloat(thresholdSetting.value) : 7.5;

    let finalScore: number | null = null;
    let isAchieved = false;
    let status = 'Pending / Provisional';

    if (cam !== null && csm !== null) {
      finalScore = Number(((cam + csm) / 2).toFixed(2));
      isAchieved = finalScore >= threshold;
      status = isAchieved ? 'Achieved' : 'Not Achieved';
    }

    // Historical snapshots for this competency
    const snapshots = db.prepare(`
      SELECT cam, csm, final_score, is_achieved, calculation_reason, timestamp
      FROM competency_score_snapshots
      WHERE student_id = ? AND competency_id = ?
      ORDER BY timestamp DESC
      LIMIT 10
    `).all(studentId, compId);

    // Badges requiring this competency
    const badgeReqs = db.prepare(`
      SELECT b.id, b.name, b.title, b.badge_color, b.icon_name
      FROM badge_definitions b
      JOIN badge_competency_requirements r ON r.badge_id = b.id
      WHERE r.competency_id = ?
    `).all(compId);

    res.json({
      success: true,
      data: {
        competency: compDef,
        cam,
        academicCourses: courses,
        csm,
        skillEntries: entries,
        finalScore,
        isAchieved,
        status,
        skillCount,
        snapshots,
        dependentBadges: badgeReqs
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/students/:id/submissions', (req: Request, res: Response) => {
  try {
    const studentId = req.params.id;
    const submissions = db.prepare(`
      SELECT e.*,
        (SELECT json_group_array(json_object('id', c.id, 'name', c.name))
         FROM evidence_competency_mappings m
         JOIN competencies c ON m.competency_id = c.id
         WHERE m.evidence_id = e.id) as competencies,
        (SELECT json_object('decision', r.decision, 'feedback', r.feedback, 'reviewed_at', r.reviewed_at, 'mentor_name', u.name)
         FROM mentor_reviews r
         JOIN mentors m ON r.mentor_id = m.id
         JOIN users u ON m.user_id = u.id
         WHERE r.evidence_id = e.id
         ORDER BY r.reviewed_at DESC LIMIT 1) as latest_review,
        (SELECT s.status FROM ai_interview_sessions s WHERE s.evidence_id = e.id) as interview_status
      FROM evidence_submissions e
      WHERE e.student_id = ?
      ORDER BY e.created_at DESC
    `).all(studentId) as any[];

    const formatted = submissions.map(s => ({
      ...s,
      competencies: JSON.parse(s.competencies || '[]'),
      latestReview: s.latest_review ? JSON.parse(s.latest_review) : null
    }));

    res.json({ success: true, data: formatted });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/students/:id/submissions', (req: Request, res: Response) => {
  try {
    const studentId = req.params.id;
    const { title, category, description, evidence_url, document_name, reflection_summary, competencies, is_draft } = req.body;

    if (!title || !category || !description || !reflection_summary) {
      return res.status(400).json({ success: false, error: 'Please provide all required evidence details and reflection.' });
    }

    if (!Array.isArray(competencies) || competencies.length === 0 || competencies.length > 4) {
      return res.status(400).json({ success: false, error: 'You must map between 1 and 4 competencies to this evidence.' });
    }

    const now = new Date().toISOString();
    const evidenceId = `ev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const status = is_draft ? 'Draft' : 'Under Mentor Review';

    const insertTx = db.transaction(() => {
      db.prepare(`
        INSERT INTO evidence_submissions (
          id, student_id, title, category, description, evidence_url, document_name, reflection_summary, status, created_at, updated_at, submitted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        evidenceId,
        studentId,
        title,
        category,
        description,
        evidence_url || null,
        document_name || null,
        reflection_summary,
        status,
        now,
        now,
        is_draft ? null : now
      );

      const insertMapping = db.prepare(`
        INSERT INTO evidence_competency_mappings (id, evidence_id, competency_id)
        VALUES (?, ?, ?)
      `);

      for (const compId of competencies) {
        insertMapping.run(`ecm_${evidenceId}_${compId}`, evidenceId, compId);
      }

      db.prepare(`
        INSERT INTO audit_logs (id, action_type, actor_id, actor_role, target_id, details, created_at)
        VALUES (?, 'EVIDENCE_SUBMITTED', ?, 'student', ?, ?, ?)
      `).run(
        `aud_${Date.now()}`,
        studentId,
        evidenceId,
        JSON.stringify({ title, category, competencies, status }),
        now
      );
    });

    insertTx();

    // Trigger real-time alert to assigned mentor
    try {
      const student = db.prepare(`
        SELECT s.id, s.mentor_id, u.name as student_name
        FROM students s
        JOIN users u ON s.user_id = u.id
        WHERE s.id = ?
      `).get(studentId) as any;

      if (student && !is_draft) {
        notifyMentors({
          mentorId: student.mentor_id,
          type: 'EVIDENCE_SUBMITTED',
          title: 'New Evidence Submission',
          message: `${student.student_name} submitted "${title}" for mentor review.`,
          targetId: evidenceId
        });
      }
    } catch (e) {
      console.warn('Failed to send evidence submission notification:', e);
    }

    res.json({ success: true, data: { evidenceId, status } });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ==========================================
// 3. MENTOR WORKFLOW
// ==========================================
router.get('/mentor/students', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    const filterAll = req.query.all === 'true';
    const reqMentorId = req.query.mentorId as string;

    let whereClause = '';
    const params: any[] = [];

    if (actor.role === 'mentor') {
      // Mentors can strictly and only see their assigned cohort
      const mentor = db.prepare('SELECT id FROM mentors WHERE user_id = ?').get(actor.id) as any;
      const mentorIdToUse = mentor?.id || (actor.id === 'usr_mnt_shalini' ? 'mnt_shalini' : 'mnt_ramesh');
      whereClause = 'WHERE s.mentor_id = ?';
      params.push(mentorIdToUse);
    } else if (reqMentorId) {
      whereClause = 'WHERE s.mentor_id = ?';
      params.push(reqMentorId);
    } else if (filterAll && actor.role === 'admin') {
      whereClause = '';
    }

    const rawStudents = db.prepare(`
      SELECT
        s.id,
        s.student_id_number,
        s.department,
        s.programme,
        s.cohort_year,
        s.mentor_id,
        m.id as mentor_record_id,
        mu.name as mentor_name,
        u.name,
        u.email,
        u.avatar_url,
        (SELECT count(*) FROM evidence_submissions WHERE student_id = s.id AND status = 'Under Mentor Review') as pending_reviews_count,
        (SELECT count(*) FROM evidence_submissions WHERE student_id = s.id AND status IN ('Approved', 'AI Evaluation Pending', 'Interview in Progress', 'Evaluated', 'Published')) as approved_submissions_count,
        (SELECT json_group_array(json_object('id', b.id, 'name', b.name, 'title', b.title, 'badgeColor', b.badge_color))
         FROM student_badge_statuses sb
         JOIN badge_definitions b ON sb.badge_id = b.id
         WHERE sb.student_id = s.id AND sb.status = 'Active') as earned_badges,
        (SELECT json_group_array(e.title)
         FROM evidence_submissions e
         WHERE e.student_id = s.id AND e.status IN ('Approved', 'Published')) as approved_artifacts
      FROM students s
      JOIN users u ON s.user_id = u.id
      LEFT JOIN mentors m ON s.mentor_id = m.id
      LEFT JOIN users mu ON m.user_id = mu.id
      ${whereClause}
      ORDER BY s.student_id_number ASC
    `).all(...params) as any[];

    const students = rawStudents.map(st => ({
      ...st,
      earned_badges: JSON.parse(st.earned_badges || '[]'),
      approved_artifacts: JSON.parse(st.approved_artifacts || '[]')
    }));

    res.json({ success: true, data: students });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/mentor/students', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    if (actor.role !== 'mentor' && actor.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Only faculty mentors or administrators can add students.' });
    }

    const { name, studentIdNumber, email, department, programme, cohortYear, mentorId: customMentorId } = req.body;
    if (!name || !studentIdNumber || !email) {
      return res.status(400).json({ success: false, error: 'Student Name, Roll Number, and Email are required.' });
    }

    // Determine mentor ID
    let assignedMentorId = customMentorId;
    if (!assignedMentorId && actor.role === 'mentor') {
      const mentor = db.prepare('SELECT id FROM mentors WHERE user_id = ?').get(actor.id) as any;
      assignedMentorId = mentor ? mentor.id : 'mnt_ramesh';
    } else if (!assignedMentorId) {
      const firstMentor = db.prepare('SELECT id FROM mentors LIMIT 1').get() as any;
      assignedMentorId = firstMentor ? firstMentor.id : 'mnt_ramesh';
    }

    // Check for existing roll number
    const existingStudent = db.prepare('SELECT id FROM students WHERE student_id_number = ?').get(studentIdNumber.trim().toUpperCase());
    if (existingStudent) {
      return res.status(400).json({ success: false, error: `Student with roll number ${studentIdNumber} already exists.` });
    }

    const cleanId = studentIdNumber.trim().replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
    const userId = `usr_std_${cleanId}`;
    const studentId = `std_${cleanId}`;
    const now = new Date().toISOString();
    const token = `pub-${cleanId}-${Date.now().toString().slice(-4)}`;

    // Create user
    db.prepare(`
      INSERT INTO users (id, email, name, role, avatar_url, created_at)
      VALUES (?, ?, ?, 'student', 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150', ?)
      ON CONFLICT(id) DO UPDATE SET email = excluded.email, name = excluded.name
    `).run(userId, email.trim().toLowerCase(), name.trim(), now);

    // Create student
    db.prepare(`
      INSERT INTO students (id, user_id, student_id_number, department, programme, cohort_year, mentor_id, public_profile_enabled, public_share_token)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
      ON CONFLICT(id) DO UPDATE SET mentor_id = excluded.mentor_id
    `).run(
      studentId,
      userId,
      studentIdNumber.trim().toUpperCase(),
      department || 'Computer Science & Engineering',
      programme || 'B.Tech CSE',
      Number(cohortYear) || 2023,
      assignedMentorId,
      token
    );

    // Create public profile settings
    db.prepare(`
      INSERT INTO public_profile_settings (student_id, is_public, show_badges, show_achieved_competencies, show_approved_evidence, show_project_links, last_updated)
      VALUES (?, 1, 1, 1, 1, 1, ?)
      ON CONFLICT(student_id) DO NOTHING
    `).run(studentId, now);

    // Audit log
    db.prepare(`
      INSERT INTO audit_logs (id, action_type, actor_id, actor_role, target_id, details, created_at)
      VALUES (?, 'MANUAL_STUDENT_ENROLLMENT', ?, ?, ?, ?, ?)
    `).run(
      `aud_${Date.now()}_${studentId}`,
      actor.id,
      actor.role,
      studentId,
      JSON.stringify({ name: name.trim(), roll: studentIdNumber.trim().toUpperCase(), mentorId: assignedMentorId }),
      now
    );

    // Recalculate profile
    recalculateAndPersistStudentProfile(studentId, 'Manual Cohort Student Enrollment', actor.id, actor.role);

    res.json({
      success: true,
      message: `Student ${name} (${studentIdNumber}) successfully enrolled under cohort.`,
      data: { studentId, userId, name, studentIdNumber: studentIdNumber.trim().toUpperCase(), mentorId: assignedMentorId }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});


router.get('/mentor/pending-submissions', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    let whereClause = "WHERE e.status = 'Under Mentor Review'";
    const params: any[] = [];

    if (actor.role === 'mentor') {
      const mentor = db.prepare('SELECT id FROM mentors WHERE user_id = ?').get(actor.id) as any;
      const mentorIdToUse = mentor?.id || (actor.id === 'usr_mnt_shalini' ? 'mnt_shalini' : 'mnt_ramesh');
      whereClause += ' AND s.mentor_id = ?';
      params.push(mentorIdToUse);
    }

    const pending = db.prepare(`
      SELECT
        e.*,
        u.name as student_name,
        s.student_id_number,
        (SELECT json_group_array(json_object('id', c.id, 'name', c.name, 'description', c.description))
         FROM evidence_competency_mappings m
         JOIN competencies c ON m.competency_id = c.id
         WHERE m.evidence_id = e.id) as competencies
      FROM evidence_submissions e
      JOIN students s ON e.student_id = s.id
      JOIN users u ON s.user_id = u.id
      ${whereClause}
      ORDER BY e.submitted_at ASC
    `).all(...params) as any[];

    const formatted = pending.map(p => ({
      ...p,
      competencies: JSON.parse(p.competencies || '[]')
    }));

    res.json({ success: true, data: formatted });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/mentor/submissions/:id/review', (req: Request, res: Response) => {
  try {
    const evidenceId = req.params.id;
    const { decision, feedback, validationNotes } = req.body;
    const actor = getActor(req);

    // Prevent student from approving their own evidence (Acceptance Test #2)
    const evidence = db.prepare(`
      SELECT e.*, s.user_id as student_user_id
      FROM evidence_submissions e
      JOIN students s ON e.student_id = s.id
      WHERE e.id = ?
    `).get(evidenceId) as any;

    if (!evidence) {
      return res.status(404).json({ success: false, error: 'Evidence submission not found' });
    }

    if (actor.role === 'student' || actor.id === evidence.student_user_id) {
      return res.status(403).json({ success: false, error: 'Students cannot review or approve their own evidence submissions.' });
    }

    if (!['Approved', 'Changes Requested', 'Rejected'].includes(decision)) {
      return res.status(400).json({ success: false, error: 'Decision must be Approved, Changes Requested, or Rejected.' });
    }

    if (!feedback || feedback.trim().length < 5) {
      return res.status(400).json({ success: false, error: 'Constructive mentor feedback is required.' });
    }

    const now = new Date().toISOString();
    let nextStatus = decision === 'Approved' ? 'AI Evaluation Pending' : decision;

    // Get mentor ID for actor
    let mentorRecord = db.prepare(`SELECT id FROM mentors WHERE user_id = ?`).get(actor.id) as any;
    let mentorId = mentorRecord?.id || 'mnt_ramesh';

    const reviewTx = db.transaction(() => {
      // 1. Insert Review record
      const reviewId = `rev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      db.prepare(`
        INSERT INTO mentor_reviews (
          id, evidence_id, mentor_id, decision, feedback, competency_validation_notes, reviewed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        reviewId,
        evidenceId,
        mentorId,
        decision,
        feedback,
        validationNotes || 'Competency alignment verified against engineering curriculum.',
        now
      );

      // 2. Update Submission status
      db.prepare(`
        UPDATE evidence_submissions
        SET status = ?, updated_at = ?
        WHERE id = ?
      `).run(nextStatus, now, evidenceId);

      // 3. Audit Log
      db.prepare(`
        INSERT INTO audit_logs (id, action_type, actor_id, actor_role, target_id, details, created_at)
        VALUES (?, 'MENTOR_REVIEWED', ?, 'mentor', ?, ?, ?)
      `).run(
        `aud_${Date.now()}`,
        mentorId,
        evidenceId,
        JSON.stringify({ decision, feedback, nextStatus }),
        now
      );
    });

    reviewTx();

    // Trigger real-time alert to student
    try {
      let notifType = 'EVIDENCE_APPROVED';
      let notifTitle = 'Evidence Approved!';
      let notifMsg = `Mentor approved your submission "${evidence.title}". AI technical viva is now unlocked!`;

      if (decision === 'Changes Requested') {
        notifType = 'EVIDENCE_CHANGES_REQUESTED';
        notifTitle = 'Changes Requested on Evidence';
        notifMsg = `Mentor requested revisions on "${evidence.title}": "${feedback}"`;
      } else if (decision === 'Rejected') {
        notifType = 'EVIDENCE_REJECTED';
        notifTitle = 'Evidence Submission Rejected';
        notifMsg = `Mentor rejected submission "${evidence.title}": "${feedback}"`;
      }

      sendRealtimeNotification({
        userId: evidence.student_user_id,
        type: notifType,
        title: notifTitle,
        message: notifMsg,
        targetId: evidenceId
      });
    } catch (e) {
      console.warn('Failed to send mentor review notification:', e);
    }

    res.json({ success: true, data: { status: nextStatus, decision } });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ==========================================
// 4. AI COMPETENCY INTERVIEW
// ==========================================
router.get('/interview/session/:evidenceId', async (req: Request, res: Response) => {
  try {
    const evidenceId = req.params.evidenceId;

    const evidence = db.prepare(`
      SELECT e.*, s.student_id_number, u.name as student_name
      FROM evidence_submissions e
      JOIN students s ON e.student_id = s.id
      JOIN users u ON s.user_id = u.id
      WHERE e.id = ?
    `).get(evidenceId) as any;

    if (!evidence) {
      return res.status(404).json({ success: false, error: 'Evidence submission not found' });
    }

    // Strict gatekeeping: Evidence must be Approved or interview pending (Acceptance Test #3)
    if (!['Approved', 'AI Evaluation Pending', 'Interview in Progress', 'Evaluated', 'Published'].includes(evidence.status)) {
      return res.status(400).json({
        success: false,
        error: `Submission is currently in "${evidence.status}" status. Only mentor-approved evidence can launch an AI competency interview.`
      });
    }

    // Check if session exists
    let session = db.prepare(`SELECT * FROM ai_interview_sessions WHERE evidence_id = ?`).get(evidenceId) as any;

    if (!session) {
      // Get mapped competencies
      const mappedComps = db.prepare(`
        SELECT c.id, c.name, c.description
        FROM evidence_competency_mappings m
        JOIN competencies c ON m.competency_id = c.id
        WHERE m.evidence_id = ?
      `).all(evidenceId) as any[];

      const now = new Date().toISOString();
      const sessionId = `ses_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

      // Generate questions (via Gemini API or fallback)
      const generatedQuestions = await generateInterviewQuestions(
        {
          id: evidence.id,
          title: evidence.title,
          category: evidence.category,
          description: evidence.description,
          reflectionSummary: evidence.reflection_summary,
          evidenceUrl: evidence.evidence_url
        },
        mappedComps
      );

      const initTx = db.transaction(() => {
        db.prepare(`
          INSERT INTO ai_interview_sessions (
            id, evidence_id, student_id, status, current_question_index, total_questions, ai_model, started_at
          ) VALUES (?, ?, ?, 'in_progress', 0, ?, 'gemini-3.8-flash', ?)
        `).run(sessionId, evidenceId, evidence.student_id, generatedQuestions.length, now);

        db.prepare(`
          UPDATE evidence_submissions SET status = 'Interview in Progress', updated_at = ? WHERE id = ?
        `).run(now, evidenceId);

        const insertQ = db.prepare(`
          INSERT INTO ai_interview_questions (
            id, session_id, question_index, competency_id, question_text, context_hint, rubric_focus
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `);

        for (let i = 0; i < generatedQuestions.length; i++) {
          const g = generatedQuestions[i];
          insertQ.run(`q_${sessionId}_${i}`, sessionId, i, g.competencyId, g.questionText, g.contextHint || '', g.rubricFocus);
        }
      });

      initTx();
      session = db.prepare(`SELECT * FROM ai_interview_sessions WHERE id = ?`).get(sessionId) as any;

      // Trigger real-time notification to student that interview questions are ready
      try {
        const student = db.prepare(`SELECT user_id FROM students WHERE id = ?`).get(evidence.student_id) as any;
        if (student?.user_id) {
          sendRealtimeNotification({
            userId: student.user_id,
            type: 'INTERVIEW_READY',
            title: 'AI Technical Viva Ready',
            message: `Your AI Technical Viva questions for "${evidence.title}" are ready. Begin your oral examination when prepared.`,
            targetId: session.id
          });
        }
      } catch (e) {
        console.warn('Failed to send interview ready notification:', e);
      }
    }

    // Retrieve questions, answers, and evaluations
    const questions = db.prepare(`
      SELECT q.*, c.name as competency_name, a.answer_text, a.submitted_at as answer_submitted_at
      FROM ai_interview_questions q
      JOIN competencies c ON q.competency_id = c.id
      LEFT JOIN ai_interview_answers a ON a.question_id = q.id
      WHERE q.session_id = ?
      ORDER BY q.question_index ASC
    `).all(session.id) as any[];

    const evaluations = db.prepare(`
      SELECT ce.*, c.name as competency_name
      FROM competency_evaluations ce
      JOIN competencies c ON ce.competency_id = c.id
      WHERE ce.session_id = ?
    `).all(session.id);

    res.json({
      success: true,
      data: {
        session,
        evidence: {
          id: evidence.id,
          title: evidence.title,
          category: evidence.category,
          description: evidence.description,
          reflection: evidence.reflection_summary,
          status: evidence.status
        },
        questions,
        evaluations
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/interview/session/:sessionId/answer', async (req: Request, res: Response) => {
  try {
    const sessionId = req.params.sessionId;
    const { questionId, answerText } = req.body;

    if (!answerText || answerText.trim().length < 10) {
      return res.status(400).json({ success: false, error: 'Please provide a substantive technical answer explaining your implementation (minimum 10 characters).' });
    }

    const session = db.prepare(`SELECT * FROM ai_interview_sessions WHERE id = ?`).get(sessionId) as any;
    if (!session) {
      return res.status(404).json({ success: false, error: 'Interview session not found' });
    }

    const now = new Date().toISOString();

    // Upsert answer
    db.prepare(`
      INSERT INTO ai_interview_answers (id, question_id, session_id, answer_text, submitted_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(question_id) DO UPDATE SET
        answer_text = excluded.answer_text,
        submitted_at = excluded.submitted_at
    `).run(`ans_${questionId}`, questionId, sessionId, answerText.trim(), now);

    // Check if all questions are answered
    const totalQ = db.prepare(`SELECT count(*) as count FROM ai_interview_questions WHERE session_id = ?`).get(sessionId) as { count: number };
    const answeredQ = db.prepare(`SELECT count(*) as count FROM ai_interview_answers WHERE session_id = ?`).get(sessionId) as { count: number };

    if (answeredQ.count >= totalQ.count) {
      // All questions completed! Run rubric evaluation via Gemini
      const evidence = db.prepare(`
        SELECT e.* FROM evidence_submissions e WHERE e.id = ?
      `).get(session.evidence_id) as any;

      const qas = db.prepare(`
        SELECT q.competency_id, c.name as competency_name, q.question_text, q.rubric_focus, a.answer_text
        FROM ai_interview_questions q
        JOIN competencies c ON q.competency_id = c.id
        JOIN ai_interview_answers a ON a.question_id = q.id
        WHERE q.session_id = ?
        ORDER BY q.question_index ASC
      `).all(sessionId) as any[];

      const evalResults = await evaluateInterviewAnswers(
        {
          title: evidence.title,
          category: evidence.category,
          description: evidence.description,
          reflectionSummary: evidence.reflection_summary
        },
        qas.map(item => ({
          competencyId: item.competency_id,
          competencyName: item.competency_name,
          questionText: item.question_text,
          rubricFocus: item.rubric_focus,
          answerText: item.answer_text
        }))
      );

      // Save evaluations and transition statuses atomically
      const completeTx = db.transaction(() => {
        const insertEval = db.prepare(`
          INSERT INTO competency_evaluations (
            id, session_id, evidence_id, student_id, competency_id, score,
            rubric_conceptual, rubric_application, rubric_reasoning, rubric_problem_solving, rubric_evidence_depth,
            rationale, evaluated_at, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'valid')
          ON CONFLICT(id) DO UPDATE SET
            score = excluded.score,
            rationale = excluded.rationale,
            evaluated_at = excluded.evaluated_at
        `);

        for (const ev of evalResults) {
          const evalId = `eval_${sessionId}_${ev.competencyId}`;
          insertEval.run(
            evalId,
            sessionId,
            session.evidence_id,
            session.student_id,
            ev.competencyId,
            ev.score,
            ev.rubricConceptual,
            ev.rubricApplication,
            ev.rubricReasoning,
            ev.rubricProblemSolving,
            ev.rubricEvidenceDepth,
            ev.rationale,
            now
          );
        }

        // Mark session completed
        db.prepare(`
          UPDATE ai_interview_sessions
          SET status = 'completed', completed_at = ?, current_question_index = total_questions
          WHERE id = ?
        `).run(now, sessionId);

        // Update evidence status to Published
        db.prepare(`
          UPDATE evidence_submissions
          SET status = 'Published', updated_at = ?
          WHERE id = ?
        `).run(now, session.evidence_id);
      });

      completeTx();

      // Recalculate student scores and badges with historical snapshot
      recalculateAndPersistStudentProfile(
        session.student_id,
        `AI Interview Evaluation Completed for "${evidence.title}"`,
        'AI_EVALUATOR',
        'system'
      );

      // Trigger real-time notifications to student & mentor
      try {
        const student = db.prepare(`
          SELECT s.user_id, s.mentor_id, u.name as student_name
          FROM students s
          JOIN users u ON s.user_id = u.id
          WHERE s.id = ?
        `).get(session.student_id) as any;

        if (student?.user_id) {
          sendRealtimeNotification({
            userId: student.user_id,
            type: 'INTERVIEW_COMPLETED',
            title: 'AI Technical Viva Evaluated',
            message: `Your AI Technical Viva for "${evidence.title}" has been scored. Your dual-channel competency twin scores are updated!`,
            targetId: session.evidence_id
          });
        }

        if (student?.mentor_id) {
          notifyMentors({
            mentorId: student.mentor_id,
            type: 'INTERVIEW_COMPLETED',
            title: 'Student AI Viva Evaluated',
            message: `${student.student_name} completed AI Technical Viva for "${evidence.title}". Competency scores have been calibrated.`,
            targetId: session.evidence_id
          });
        }
      } catch (e) {
        console.warn('Failed to send interview completion notification:', e);
      }

      return res.json({
        success: true,
        data: {
          isCompleted: true,
          evaluations: evalResults
        }
      });
    } else {
      // Advance question index
      const nextIdx = session.current_question_index + 1;
      db.prepare(`UPDATE ai_interview_sessions SET current_question_index = ? WHERE id = ?`).run(nextIdx, sessionId);

      return res.json({
        success: true,
        data: {
          isCompleted: false,
          currentQuestionIndex: nextIdx,
          answeredCount: answeredQ.count,
          totalQuestions: totalQ.count
        }
      });
    }
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Student challenges an evaluation
router.post('/interview/session/:sessionId/challenge', (req: Request, res: Response) => {
  try {
    const { evaluationId, reason } = req.body;
    const actor = getActor(req);

    if (!reason || reason.trim().length < 15) {
      return res.status(400).json({ success: false, error: 'Please explain your technical justification for requesting an evaluation review.' });
    }

    const evaluation = db.prepare(`SELECT * FROM competency_evaluations WHERE id = ?`).get(evaluationId) as any;
    if (!evaluation) {
      return res.status(404).json({ success: false, error: 'Evaluation record not found' });
    }

    const now = new Date().toISOString();
    const requestId = `revreq_${Date.now()}`;

    db.prepare(`
      INSERT INTO review_requests (id, evaluation_id, student_id, reason, status, created_at)
      VALUES (?, ?, ?, ?, 'pending', ?)
    `).run(requestId, evaluationId, evaluation.student_id, reason.trim(), now);

    db.prepare(`
      INSERT INTO audit_logs (id, action_type, actor_id, actor_role, target_id, details, created_at)
      VALUES (?, 'EVALUATION_REVIEW_REQUESTED', ?, 'student', ?, ?, ?)
    `).run(`aud_${Date.now()}`, actor.id, evaluationId, JSON.stringify({ reason }), now);

    res.json({ success: true, data: { requestId, message: 'Review request filed with faculty mentor.' } });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ==========================================
// 5. PUBLIC & RECRUITER VIEW
// ==========================================
router.get('/public/profile/:tokenOrStudentId', (req: Request, res: Response) => {
  try {
    const token = req.params.tokenOrStudentId;
    const student = db.prepare(`
      SELECT s.*, u.name, u.email, u.avatar_url
      FROM students s
      JOIN users u ON s.user_id = u.id
      WHERE s.public_share_token = ? OR s.id = ?
    `).get(token, token) as any;

    if (!student) {
      return res.status(404).json({ success: false, error: 'Student public profile not found' });
    }

    const settings = db.prepare(`SELECT * FROM public_profile_settings WHERE student_id = ?`).get(student.id) as any;
    if (!settings || settings.is_public !== 1) {
      return res.status(403).json({ success: false, error: 'This student has chosen to keep their profile private.' });
    }

    // Evaluate live competencies
    const competencies = evaluateStudentCompetencies(student.id);
    const badges = evaluateStudentBadges(student.id, competencies);

    // Filter strictly based on consent and public rules:
    // Only show achieved competencies (>= 7.50)
    const achievedCompetencies = competencies.filter(c => c.isAchieved).map(c => ({
      competencyId: c.competencyId,
      name: c.name,
      category: c.category,
      finalScore: c.finalScore,
      intensityLevel: c.intensityLevel,
      skillEntryCount: c.skillEntryCount
    }));

    // Only show active badges
    const earnedBadges = badges.filter(b => b.status === 'Active').map(b => ({
      badgeId: b.badgeId,
      name: b.name,
      title: b.title,
      description: b.description,
      iconName: b.iconName,
      badgeColor: b.badgeColor,
      earnedAt: b.earnedAt
    }));

    // Filter approved public evidence summaries (NO internal mentor comments, private docs)
    const publicEvidence = db.prepare(`
      SELECT
        e.id, e.title, e.category, e.description, e.evidence_url, e.submitted_at
      FROM evidence_submissions e
      WHERE e.student_id = ? AND e.status = 'Published'
      ORDER BY e.submitted_at DESC
    `).all(student.id);

    res.json({
      success: true,
      data: {
        studentName: student.name,
        studentIdNumber: student.student_id_number,
        department: student.department,
        programme: student.programme,
        cohortYear: student.cohort_year,
        achievedCompetencies: settings.show_achieved_competencies ? achievedCompetencies : [],
        earnedBadges: settings.show_badges ? earnedBadges : [],
        approvedEvidence: settings.show_approved_evidence ? publicEvidence : [],
        totalAchieved: achievedCompetencies.length,
        totalBadges: earnedBadges.length
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/students/:id/public-settings', (req: Request, res: Response) => {
  try {
    const studentId = req.params.id;
    const { is_public, show_badges, show_achieved_competencies, show_approved_evidence, show_project_links } = req.body;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO public_profile_settings (
        student_id, is_public, show_badges, show_achieved_competencies, show_approved_evidence, show_project_links, last_updated
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(student_id) DO UPDATE SET
        is_public = excluded.is_public,
        show_badges = excluded.show_badges,
        show_achieved_competencies = excluded.show_achieved_competencies,
        show_approved_evidence = excluded.show_approved_evidence,
        show_project_links = excluded.show_project_links,
        last_updated = excluded.last_updated
    `).run(
      studentId,
      is_public ? 1 : 0,
      show_badges ? 1 : 0,
      show_achieved_competencies ? 1 : 0,
      show_approved_evidence ? 1 : 0,
      show_project_links ? 1 : 0,
      now
    );

    res.json({ success: true, message: 'Privacy preferences updated.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ==========================================
// 6. ADMINISTRATOR & INSTITUTIONAL ANALYTICS
// ==========================================
router.get('/admin/overview', (req: Request, res: Response) => {
  try {
    const userCount = db.prepare(`SELECT count(*) as count FROM users`).get() as any;
    const studentCount = db.prepare(`SELECT count(*) as count FROM students`).get() as any;
    const evidenceCount = db.prepare(`SELECT count(*) as count FROM evidence_submissions`).get() as any;
    const evaluationCount = db.prepare(`SELECT count(*) as count FROM competency_evaluations WHERE status = 'valid'`).get() as any;
    const courseCount = db.prepare(`SELECT count(*) as count FROM courses`).get() as any;

    const thresholdSetting = db.prepare(`SELECT value FROM application_settings WHERE key = 'attainment_threshold'`).get() as any;

    res.json({
      success: true,
      data: {
        totalUsers: userCount.count,
        totalStudents: studentCount.count,
        totalSubmissions: evidenceCount.count,
        totalEvaluations: evaluationCount.count,
        totalCourses: courseCount.count,
        attainmentThreshold: thresholdSetting?.value || '7.5'
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/admin/competencies', (req: Request, res: Response) => {
  try {
    const competencies = db.prepare(`
      SELECT c.*,
        (SELECT count(*) FROM course_competency_mappings WHERE competency_id = c.id) as mapped_courses_count,
        (SELECT count(*) FROM badge_competency_requirements WHERE competency_id = c.id) as required_in_badges_count
      FROM competencies c
      ORDER BY c.id ASC
    `).all();

    res.json({ success: true, data: competencies });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/admin/competencies', (req: Request, res: Response) => {
  try {
    const { id, name, category, description } = req.body;
    const actor = getActor(req);

    if (actor.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Only administrators can create competencies.' });
    }

    if (!id || !name || !description) {
      return res.status(400).json({ success: false, error: 'Competency ID, Name, and Description are required.' });
    }

    const cleanId = id.toUpperCase().trim();
    const existing = db.prepare('SELECT id FROM competencies WHERE id = ?').get(cleanId);
    if (existing) {
      return res.status(400).json({ success: false, error: `Competency with ID ${cleanId} already exists.` });
    }

    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO competencies (id, name, category, description, updated_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(cleanId, name.trim(), category?.trim() || 'Core Computing', description.trim(), now);

    db.prepare(`
      INSERT INTO audit_logs (id, action_type, actor_id, actor_role, target_id, details, created_at)
      VALUES (?, 'COMPETENCY_CREATED', ?, 'admin', ?, ?, ?)
    `).run(`aud_${Date.now()}`, actor.id, cleanId, JSON.stringify({ name, category, description }), now);

    res.json({ success: true, message: `Competency ${cleanId} created successfully.` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/admin/competencies/:id', (req: Request, res: Response) => {
  try {
    const compId = req.params.id;
    const { name, description, category } = req.body;
    const actor = getActor(req);

    if (actor.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Only administrators can update competency definitions.' });
    }

    if (!description || description.trim().length < 5) {
      return res.status(400).json({ success: false, error: 'Description must be at least 5 characters.' });
    }

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE competencies
      SET name = COALESCE(?, name),
          description = ?,
          category = COALESCE(?, category),
          updated_at = ?
      WHERE id = ?
    `).run(name ? name.trim() : null, description.trim(), category || null, now, compId);

    db.prepare(`
      INSERT INTO audit_logs (id, action_type, actor_id, actor_role, target_id, details, created_at)
      VALUES (?, 'COMPETENCY_DEFINITION_UPDATED', ?, 'admin', ?, ?, ?)
    `).run(`aud_${Date.now()}`, actor.id, compId, JSON.stringify({ name, description, category }), now);

    res.json({ success: true, message: `Competency ${compId} updated.` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/admin/competencies/:id', (req: Request, res: Response) => {
  try {
    const compId = req.params.id;
    const actor = getActor(req);

    if (actor.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Only administrators can delete competencies.' });
    }

    const existing = db.prepare('SELECT id FROM competencies WHERE id = ?').get(compId);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Competency not found.' });
    }

    const deleteTx = db.transaction(() => {
      db.prepare('DELETE FROM course_competency_mappings WHERE competency_id = ?').run(compId);
      db.prepare('DELETE FROM badge_competency_requirements WHERE competency_id = ?').run(compId);
      db.prepare('DELETE FROM evidence_competency_mappings WHERE competency_id = ?').run(compId);
      db.prepare('DELETE FROM competencies WHERE id = ?').run(compId);
    });

    deleteTx();

    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO audit_logs (id, action_type, actor_id, actor_role, target_id, details, created_at)
      VALUES (?, 'COMPETENCY_DELETED', ?, 'admin', ?, ?, ?)
    `).run(`aud_${Date.now()}`, actor.id, compId, JSON.stringify({ deletedCompId: compId }), now);

    res.json({ success: true, message: `Competency ${compId} removed successfully.` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/admin/courses', (req: Request, res: Response) => {
  try {
    const courses = db.prepare(`
      SELECT c.*,
        (SELECT json_group_array(m.competency_id) FROM course_competency_mappings m WHERE m.course_id = c.id) as mapped_competencies,
        (SELECT count(*) FROM academic_scores WHERE course_id = c.id) as student_scores_count
      FROM courses c
      ORDER BY c.semester ASC, c.code ASC
    `).all() as any[];

    const formatted = courses.map(crs => ({
      ...crs,
      mapped_competencies: JSON.parse(crs.mapped_competencies || '[]')
    }));

    res.json({ success: true, data: formatted });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/admin/courses', (req: Request, res: Response) => {
  try {
    const { code, name, credits, semester, competencies } = req.body;
    const actor = getActor(req);

    if (actor.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Only administrators can add courses.' });
    }

    if (!code || !name || !semester) {
      return res.status(400).json({ success: false, error: 'Course code, name, and semester are required.' });
    }

    if (!Array.isArray(competencies) || competencies.length > 4) {
      return res.status(400).json({ success: false, error: 'A course can map to a maximum of 4 competencies.' });
    }

    const courseId = `CS_${code.replace(/[^A-Za-z0-9]/g, '')}`;

    const insertTx = db.transaction(() => {
      db.prepare(`
        INSERT INTO courses (id, code, name, credits, semester)
        VALUES (?, ?, ?, ?, ?)
      `).run(courseId, code.toUpperCase(), name, Number(credits) || 4, Number(semester));

      const insertMap = db.prepare(`
        INSERT INTO course_competency_mappings (id, course_id, competency_id, weight)
        VALUES (?, ?, ?, 1.0)
      `);

      for (const compId of competencies) {
        insertMap.run(`${courseId}_${compId}`, courseId, compId);
      }
    });

    insertTx();
    res.json({ success: true, message: `Course ${code} added.` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/admin/courses/:id', (req: Request, res: Response) => {
  try {
    const courseId = req.params.id;
    const { name, credits, semester, competencies } = req.body;
    const actor = getActor(req);

    if (actor.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Only administrators can update course configurations.' });
    }

    const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId) as any;
    if (!course) {
      return res.status(404).json({ success: false, error: 'Course not found' });
    }

    if (competencies && (!Array.isArray(competencies) || competencies.length > 4)) {
      return res.status(400).json({ success: false, error: 'A course can map to a maximum of 4 competencies.' });
    }

    const now = new Date().toISOString();
    const updateTx = db.transaction(() => {
      if (name || credits !== undefined || semester !== undefined) {
        db.prepare(`
          UPDATE courses
          SET name = COALESCE(?, name),
              credits = COALESCE(?, credits),
              semester = COALESCE(?, semester)
          WHERE id = ?
        `).run(name || null, credits !== undefined ? Number(credits) : null, semester !== undefined ? Number(semester) : null, courseId);
      }

      if (Array.isArray(competencies)) {
        db.prepare('DELETE FROM course_competency_mappings WHERE course_id = ?').run(courseId);
        const insertMap = db.prepare(`
          INSERT INTO course_competency_mappings (id, course_id, competency_id, weight)
          VALUES (?, ?, ?, 1.0)
        `);
        for (const compId of competencies) {
          insertMap.run(`${courseId}_${compId}`, courseId, compId);
        }
      }

      // Find affected students to recalculate dual-channel CAM
      const affectedStudents = db.prepare('SELECT DISTINCT student_id FROM academic_scores WHERE course_id = ?').all(courseId) as { student_id: string }[];
      for (const st of affectedStudents) {
        recalculateAndPersistStudentProfile(st.student_id, `Course ${course.code} Competency Mapping Updated by Admin`, actor.id, 'admin');
      }

      db.prepare(`
        INSERT INTO audit_logs (id, action_type, actor_id, actor_role, target_id, details, created_at)
        VALUES (?, 'COURSE_MAPPINGS_UPDATED', ?, 'admin', ?, ?, ?)
      `).run(`aud_${Date.now()}`, actor.id, courseId, JSON.stringify({ code: course.code, competencies }), now);
    });

    updateTx();
    res.json({ success: true, message: `Course ${course.code} competency matrix updated.` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Bulk import course-to-competency mappings
router.post('/admin/courses/import-mappings', (req: Request, res: Response) => {
  try {
    const { records } = req.body;
    const actor = getActor(req);

    if (actor.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Only administrators can import course mappings.' });
    }

    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ success: false, error: 'Please provide course mapping records.' });
    }

    const now = new Date().toISOString();
    const affectedCourses: string[] = [];

    const importTx = db.transaction(() => {
      for (const rec of records) {
        const code = (rec.code || rec.course_code || '').trim().toUpperCase();
        if (!code) continue;
        const name = (rec.name || rec.course_name || code).trim();
        const semester = Number(rec.semester) || 1;
        const credits = Number(rec.credits) || 4;

        let comps: string[] = [];
        if (Array.isArray(rec.competencies)) {
          comps = rec.competencies;
        } else if (typeof rec.competencies === 'string') {
          comps = rec.competencies.split(/[;,|]/).map((s: string) => s.trim().toUpperCase()).filter(Boolean);
        }
        if (comps.length > 4) comps = comps.slice(0, 4);

        const courseId = `CS_${code.replace(/[^A-Za-z0-9]/g, '')}`;
        affectedCourses.push(courseId);

        db.prepare(`
          INSERT INTO courses (id, code, name, credits, semester)
          VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            name = excluded.name,
            credits = excluded.credits,
            semester = excluded.semester
        `).run(courseId, code, name, credits, semester);

        db.prepare('DELETE FROM course_competency_mappings WHERE course_id = ?').run(courseId);

        const insertMap = db.prepare(`
          INSERT INTO course_competency_mappings (id, course_id, competency_id, weight)
          VALUES (?, ?, ?, 1.0)
        `);

        for (const cid of comps) {
          insertMap.run(`${courseId}_${cid}`, courseId, cid);
        }
      }
    });

    importTx();

    // Recalculate dual-channel CAM for students enrolled in these courses
    for (const cId of affectedCourses) {
      const affectedStudents = db.prepare('SELECT DISTINCT student_id FROM academic_scores WHERE course_id = ?').all(cId) as { student_id: string }[];
      for (const st of affectedStudents) {
        recalculateAndPersistStudentProfile(st.student_id, `Course Mapping Bulk Import by Admin`, actor.id, 'admin');
      }
    }

    db.prepare(`
      INSERT INTO audit_logs (id, action_type, actor_id, actor_role, target_id, details, created_at)
      VALUES (?, 'COURSE_MAPPINGS_BULK_IMPORTED', ?, 'admin', 'courses', ?, ?)
    `).run(`aud_${Date.now()}`, actor.id, JSON.stringify({ count: records.length }), now);

    res.json({ success: true, message: `Successfully imported ${records.length} course-to-competency mappings.` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Admin Faculty Mentors Management & Student Assignment
router.get('/admin/mentors', (req: Request, res: Response) => {
  try {
    const mentors = db.prepare(`
      SELECT
        m.id,
        m.user_id,
        m.faculty_id_number,
        m.department,
        m.designation,
        u.name,
        u.email,
        u.avatar_url,
        (SELECT count(*) FROM students WHERE mentor_id = m.id) as assigned_students_count,
        (SELECT json_group_array(json_object('id', s.id, 'name', su.name, 'roll', s.student_id_number))
         FROM students s
         JOIN users su ON s.user_id = su.id
         WHERE s.mentor_id = m.id) as assigned_students
      FROM mentors m
      JOIN users u ON m.user_id = u.id
      ORDER BY u.name ASC
    `).all() as any[];

    const formatted = mentors.map(m => ({
      ...m,
      assigned_students: JSON.parse(m.assigned_students || '[]')
    }));

    res.json({ success: true, data: formatted });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/admin/mentors', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    if (actor.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Only administrators can create faculty mentors.' });
    }

    const { name, email, facultyIdNumber, department, designation } = req.body;
    if (!name || !email || !facultyIdNumber) {
      return res.status(400).json({ success: false, error: 'Faculty Name, Email, and Faculty ID Number are required.' });
    }

    const existingFaculty = db.prepare('SELECT id FROM mentors WHERE faculty_id_number = ?').get(facultyIdNumber.trim().toUpperCase());
    if (existingFaculty) {
      return res.status(400).json({ success: false, error: `Faculty mentor with ID ${facultyIdNumber} already exists.` });
    }

    const cleanId = facultyIdNumber.trim().replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
    const userId = `usr_mnt_${cleanId}`;
    const mentorId = `mnt_${cleanId}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO users (id, email, name, role, avatar_url, created_at)
      VALUES (?, ?, ?, 'mentor', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', ?)
      ON CONFLICT(id) DO UPDATE SET email = excluded.email, name = excluded.name
    `).run(userId, email.trim().toLowerCase(), name.trim(), now);

    db.prepare(`
      INSERT INTO mentors (id, user_id, faculty_id_number, department, designation)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      mentorId,
      userId,
      facultyIdNumber.trim().toUpperCase(),
      department || 'Computer Science & Engineering',
      designation || 'Faculty Mentor & Academic Advisor'
    );

    // Audit log
    db.prepare(`
      INSERT INTO audit_logs (id, action_type, actor_id, actor_role, target_id, details, created_at)
      VALUES (?, 'REGISTER_FACULTY_MENTOR', ?, 'admin', ?, ?, ?)
    `).run(
      `aud_${Date.now()}_${mentorId}`,
      actor.id,
      mentorId,
      JSON.stringify({ name: name.trim(), facultyId: facultyIdNumber.trim().toUpperCase() }),
      now
    );

    res.json({
      success: true,
      message: `Faculty mentor ${name} (${facultyIdNumber}) successfully registered.`,
      data: { mentorId, userId, name, facultyIdNumber }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/admin/students/:id/assign-mentor', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    if (actor.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Only administrators can assign students to faculty mentors.' });
    }

    const studentId = req.params.id;
    const { mentorId } = req.body;

    if (!mentorId) {
      return res.status(400).json({ success: false, error: 'Mentor ID is required.' });
    }

    const mentor = db.prepare(`
      SELECT m.id, u.name
      FROM mentors m
      JOIN users u ON m.user_id = u.id
      WHERE m.id = ?
    `).get(mentorId) as any;

    if (!mentor) {
      return res.status(404).json({ success: false, error: 'Faculty mentor not found.' });
    }

    const student = db.prepare(`
      SELECT s.id, u.name, s.student_id_number
      FROM students s
      JOIN users u ON s.user_id = u.id
      WHERE s.id = ? OR s.student_id_number = ?
    `).get(studentId, studentId) as any;

    if (!student) {
      return res.status(404).json({ success: false, error: 'Student not found.' });
    }

    db.prepare('UPDATE students SET mentor_id = ? WHERE id = ?').run(mentor.id, student.id);

    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO audit_logs (id, action_type, actor_id, actor_role, target_id, details, created_at)
      VALUES (?, 'ASSIGN_STUDENT_MENTOR', ?, 'admin', ?, ?, ?)
    `).run(
      `aud_${Date.now()}_${student.id}`,
      actor.id,
      student.id,
      JSON.stringify({ student: student.name, roll: student.student_id_number, mentor: mentor.name, mentorId: mentor.id }),
      now
    );

    recalculateAndPersistStudentProfile(student.id, `Reassigned to faculty mentor ${mentor.name}`, actor.id, 'admin');

    res.json({
      success: true,
      message: `Student ${student.name} successfully assigned to faculty mentor ${mentor.name}.`,
      data: { studentId: student.id, mentorId: mentor.id, mentorName: mentor.name }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Admin Badge Rules Management
router.get('/admin/badge-rules', (req: Request, res: Response) => {
  try {
    const badges = db.prepare(`
      SELECT
        b.*,
        (SELECT json_group_array(json_object('id', c.id, 'name', c.name))
         FROM badge_competency_requirements r
         JOIN competencies c ON r.competency_id = c.id
         WHERE r.badge_id = b.id) as required_competencies,
        (SELECT count(*) FROM student_badge_statuses sb WHERE sb.badge_id = b.id AND sb.status = 'Active') as active_student_count
      FROM badge_definitions b
      ORDER BY b.id ASC
    `).all() as any[];

    const formatted = badges.map(b => ({
      id: b.id,
      name: b.name,
      title: b.title,
      description: b.description,
      iconName: b.icon_name,
      badgeColor: b.badge_color,
      activeStudentCount: b.active_student_count,
      requiredCompetencies: JSON.parse(b.required_competencies || '[]')
    }));

    res.json({ success: true, data: formatted });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/admin/badge-rules', (req: Request, res: Response) => {
  try {
    const { id, name, title, description, iconName, badgeColor, requiredCompetencies } = req.body;
    const actor = getActor(req);

    if (actor.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Only administrators can create badge rules.' });
    }

    if (!id || !name || !title || !Array.isArray(requiredCompetencies) || requiredCompetencies.length === 0) {
      return res.status(400).json({ success: false, error: 'Badge ID, Name, Title, and at least one mapped competency are required.' });
    }

    const cleanId = id.toUpperCase().trim();
    const existing = db.prepare('SELECT id FROM badge_definitions WHERE id = ?').get(cleanId);
    if (existing) {
      return res.status(400).json({ success: false, error: `Badge ${cleanId} already exists.` });
    }

    const insertTx = db.transaction(() => {
      db.prepare(`
        INSERT INTO badge_definitions (id, name, title, description, icon_name, badge_color)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(cleanId, name.trim(), title.trim(), description?.trim() || '', iconName || 'Award', badgeColor || '#8b5cf6');

      const insertReq = db.prepare(`
        INSERT INTO badge_competency_requirements (id, badge_id, competency_id)
        VALUES (?, ?, ?)
      `);

      for (const cid of requiredCompetencies) {
        insertReq.run(`bcr_${cleanId}_${cid}`, cleanId, cid);
      }
    });

    insertTx();

    // Recalculate badge statuses across cohort
    const students = db.prepare('SELECT id FROM students').all() as Array<{ id: string }>;
    for (const st of students) {
      recalculateAndPersistStudentProfile(st.id, `New Badge ${cleanId} Created`, actor.id, 'admin');
    }

    res.json({ success: true, message: `Badge ${cleanId} registered and evaluated across student cohort.` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/admin/badge-rules/:id', (req: Request, res: Response) => {
  try {
    const badgeId = req.params.id;
    const { name, title, description, iconName, badgeColor, requiredCompetencies } = req.body;
    const actor = getActor(req);

    if (actor.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Only administrators can update badge rules.' });
    }

    if (!title || !requiredCompetencies || !Array.isArray(requiredCompetencies) || requiredCompetencies.length === 0) {
      return res.status(400).json({ success: false, error: 'Badge title and at least one mapped competency are required.' });
    }

    const updateTx = db.transaction(() => {
      db.prepare(`
        UPDATE badge_definitions
        SET name = COALESCE(?, name),
            title = COALESCE(?, title),
            description = COALESCE(?, description),
            icon_name = COALESCE(?, icon_name),
            badge_color = COALESCE(?, badge_color)
        WHERE id = ?
      `).run(name || null, title || null, description || null, iconName || null, badgeColor || null, badgeId);

      db.prepare('DELETE FROM badge_competency_requirements WHERE badge_id = ?').run(badgeId);

      const insertReq = db.prepare(`
        INSERT INTO badge_competency_requirements (id, badge_id, competency_id)
        VALUES (?, ?, ?)
      `);

      for (const cid of requiredCompetencies) {
        insertReq.run(`bcr_${badgeId}_${cid}`, badgeId, cid);
      }
    });

    updateTx();

    // Recalculate badge statuses across all students
    const students = db.prepare('SELECT id FROM students').all() as Array<{ id: string }>;
    for (const st of students) {
      recalculateAndPersistStudentProfile(st.id, `Badge Rule ${badgeId} Updated by Admin`, actor.id, 'admin');
    }

    res.json({ success: true, message: `Badge ${badgeId} rules updated successfully and cohort re-evaluated.` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/admin/badge-rules/:id', (req: Request, res: Response) => {
  try {
    const badgeId = req.params.id;
    const actor = getActor(req);

    if (actor.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Only administrators can delete badge rules.' });
    }

    const deleteTx = db.transaction(() => {
      db.prepare('DELETE FROM student_badge_statuses WHERE badge_id = ?').run(badgeId);
      db.prepare('DELETE FROM badge_competency_requirements WHERE badge_id = ?').run(badgeId);
      db.prepare('DELETE FROM badge_definitions WHERE id = ?').run(badgeId);
    });

    deleteTx();
    res.json({ success: true, message: `Badge ${badgeId} deleted.` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Faculty Mentor Academic Scores Entry
router.post('/mentor/academic-scores', (req: Request, res: Response) => {
  try {
    const { studentId, courseCode, courseName, score, grade, semester, academicYear, provenance } = req.body;
    const actor = getActor(req);

    if (actor.role !== 'mentor' && actor.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Only faculty mentors or administrators can enter academic marks.' });
    }

    if (!studentId || !courseCode || score === undefined || score === null) {
      return res.status(400).json({ success: false, error: 'Student, Course Code, and Score are required.' });
    }

    const numScore = parseFloat(score);
    if (isNaN(numScore) || numScore < 0 || numScore > 100) {
      return res.status(400).json({ success: false, error: 'Score must be a valid number between 0 and 100 (or 0 and 10).' });
    }

    // Normalize score if entered on 100-point scale: convert to 10-point scale if > 10
    const normalizedScore = numScore > 10 ? Number((numScore / 10).toFixed(2)) : numScore;

    // Find student
    const student = db.prepare('SELECT id, user_id FROM students WHERE id = ? OR student_id_number = ?').get(studentId, studentId) as any;
    if (!student) {
      return res.status(404).json({ success: false, error: 'Student not found.' });
    }

    // Find or create course
    const cleanCode = courseCode.trim().toUpperCase();
    const courseId = `CS_${cleanCode.replace(/[^A-Za-z0-9]/g, '')}`;
    let course = db.prepare('SELECT id FROM courses WHERE id = ?').get(courseId);
    if (!course) {
      db.prepare(`
        INSERT INTO courses (id, code, name, credits, semester)
        VALUES (?, ?, ?, 4, ?)
      `).run(courseId, cleanCode, courseName?.trim() || `Course ${cleanCode}`, Number(semester) || 1);
    }

    const now = new Date().toISOString();
    const recordId = `sc_${student.id}_${courseId}`;
    const batchProvenance = provenance || `Faculty Mentor Assessment (${actor.name || 'Faculty Oversight'})`;

    db.prepare(`
      INSERT INTO academic_scores (id, student_id, course_id, score, grade, term, academic_year, provenance, imported_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        score = excluded.score,
        grade = excluded.grade,
        term = excluded.term,
        academic_year = excluded.academic_year,
        provenance = excluded.provenance,
        imported_at = excluded.imported_at
    `).run(
      recordId,
      student.id,
      courseId,
      normalizedScore,
      grade || (normalizedScore >= 9 ? 'A+' : normalizedScore >= 8 ? 'A' : normalizedScore >= 7 ? 'B+' : 'B'),
      semester ? `Semester ${semester}` : 'Semester 1',
      academicYear || '2025-26',
      batchProvenance,
      now
    );

    // Recalculate student profile live
    recalculateAndPersistStudentProfile(student.id, `Academic Marks Entered by Mentor: ${cleanCode}`, actor.id, 'mentor');

    res.json({
      success: true,
      message: `Academic score for ${cleanCode} (${normalizedScore}/10) recorded for student. Twin profile recalculated.`,
      data: { studentId: student.id, courseId, score: normalizedScore }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/mentor/academic-scores', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    let whereClause = '';
    const params: any[] = [];

    if (actor.role === 'mentor') {
      const mentor = db.prepare('SELECT id FROM mentors WHERE user_id = ?').get(actor.id) as any;
      const mentorIdToUse = mentor?.id || (actor.id === 'usr_mnt_shalini' ? 'mnt_shalini' : 'mnt_ramesh');
      whereClause = 'WHERE s.mentor_id = ?';
      params.push(mentorIdToUse);
    }

    const scores = db.prepare(`
      SELECT
        sc.id,
        sc.student_id,
        s.student_id_number,
        u.name as student_name,
        c.code as course_code,
        c.name as course_name,
        sc.score,
        sc.grade,
        sc.term,
        sc.academic_year,
        sc.provenance,
        sc.imported_at as recorded_at
      FROM academic_scores sc
      JOIN students s ON sc.student_id = s.id
      JOIN users u ON s.user_id = u.id
      JOIN courses c ON sc.course_id = c.id
      ${whereClause}
      ORDER BY sc.imported_at DESC
      LIMIT 100
    `).all(...params);

    res.json({ success: true, data: scores });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/admin/academic-scores/import', (req: Request, res: Response) => {
  try {
    const { records, provenance } = req.body;
    const actor = getActor(req);

    if (actor.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Only administrators can import academic scores.' });
    }

    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ success: false, error: 'No score records provided for import.' });
    }

    const now = new Date().toISOString();
    const batchProvenance = provenance || `Academic Batch Import by ${actor.name} (${now.slice(0, 10)})`;
    const affectedStudents = new Set<string>();

    const importTx = db.transaction(() => {
      const insertScore = db.prepare(`
        INSERT INTO academic_scores (id, student_id, course_id, score, grade, term, academic_year, imported_at, provenance)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(student_id, course_id) DO UPDATE SET
          score = excluded.score,
          grade = excluded.grade,
          term = excluded.term,
          academic_year = excluded.academic_year,
          imported_at = excluded.imported_at,
          provenance = excluded.provenance
      `);

      for (const r of records) {
        // Validate student exists
        const student = db.prepare(`SELECT id FROM students WHERE id = ? OR student_id_number = ?`).get(r.studentId, r.studentId) as any;
        if (!student) continue;

        // Validate course exists
        const course = db.prepare(`SELECT id FROM courses WHERE id = ? OR code = ?`).get(r.courseId, r.courseId) as any;
        if (!course) continue;

        const scoreNum = Math.min(10, Math.max(0, parseFloat(r.score)));
        const scoreId = `sc_${student.id}_${course.id}`;

        insertScore.run(
          scoreId,
          student.id,
          course.id,
          scoreNum,
          r.grade || (scoreNum >= 9 ? 'O' : scoreNum >= 8 ? 'A+' : scoreNum >= 7 ? 'A' : 'B+'),
          r.term || 'Semester 1',
          r.academicYear || '2025-26',
          now,
          batchProvenance
        );

        affectedStudents.add(student.id);
      }
    });

    importTx();

    // Recalculate affected students
    for (const sid of affectedStudents) {
      recalculateAndPersistStudentProfile(sid, `Academic scores imported from ${batchProvenance}`, actor.id, 'admin');
    }

    res.json({
      success: true,
      data: {
        importedCount: records.length,
        affectedStudentsCount: affectedStudents.size,
        provenance: batchProvenance
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/admin/audit-logs', (req: Request, res: Response) => {
  try {
    const logs = db.prepare(`
      SELECT * FROM audit_logs
      ORDER BY created_at DESC
      LIMIT 100
    `).all();

    res.json({ success: true, data: logs });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/admin/analytics', (req: Request, res: Response) => {
  try {
    const actor = getActor(req);
    let mentorFilter = '';
    const params: any[] = [];

    if (actor.role === 'mentor') {
      const mentor = db.prepare('SELECT id FROM mentors WHERE user_id = ?').get(actor.id) as any;
      const mentorIdToUse = mentor?.id || (actor.id === 'usr_mnt_shalini' ? 'mnt_shalini' : 'mnt_ramesh');
      mentorFilter = 'WHERE s.mentor_id = ?';
      params.push(mentorIdToUse);
    }

    const students = db.prepare(`
      SELECT s.*, u.name, u.email, u.avatar_url
      FROM students s
      JOIN users u ON s.user_id = u.id
      ${mentorFilter}
      ORDER BY s.student_id_number ASC
    `).all(...params) as any[];
    const cohortSize = students.length;

    // Build real attainment breakdown across all students
    const compAttainmentCounts: Record<string, { name: string; category: string; achieved: number; pending: number; notAchieved: number; avgScoreSum: number; validCount: number }> = {};

    for (const comp of COMPETENCY_DEFINITIONS) {
      compAttainmentCounts[comp.id] = {
        name: comp.name,
        category: comp.category,
        achieved: 0,
        pending: 0,
        notAchieved: 0,
        avgScoreSum: 0,
        validCount: 0
      };
    }

    // Category breakdown accumulator
    const categoryBreakdown: Record<string, { totalPossible: number; achievedSum: number; scoreSum: number; scoreCount: number }> = {};
    for (const comp of COMPETENCY_DEFINITIONS) {
      if (!categoryBreakdown[comp.category]) {
        categoryBreakdown[comp.category] = { totalPossible: 0, achievedSum: 0, scoreSum: 0, scoreCount: 0 };
      }
      categoryBreakdown[comp.category].totalPossible += cohortSize;
    }

    // Build student list with individual metrics
    const studentsList = students.map(s => {
      const comps = evaluateStudentCompetencies(s.id);
      const badges = evaluateStudentBadges(s.id, comps);
      const achievedCount = comps.filter(c => c.isAchieved).length;
      const pendingCount = comps.filter(c => c.status === 'Pending / Provisional').length;
      const activeBadges = badges.filter(b => b.status === 'Active');
      const validScores = comps.filter(c => c.finalScore !== null).map(c => c.finalScore as number);
      const meanScore = validScores.length > 0 ? Number((validScores.reduce((a, b) => a + b, 0) / validScores.length).toFixed(2)) : 0;
      const subCount = db.prepare(`SELECT count(*) as count FROM evidence_submissions WHERE student_id = ?`).get(s.id) as { count: number };

      for (const c of comps) {
        if (compAttainmentCounts[c.competencyId]) {
          if (c.status === 'Achieved') compAttainmentCounts[c.competencyId].achieved++;
          else if (c.status === 'Pending / Provisional') compAttainmentCounts[c.competencyId].pending++;
          else compAttainmentCounts[c.competencyId].notAchieved++;

          if (c.finalScore !== null) {
            compAttainmentCounts[c.competencyId].avgScoreSum += c.finalScore;
            compAttainmentCounts[c.competencyId].validCount++;
          }
        }

        if (categoryBreakdown[c.category]) {
          if (c.isAchieved) categoryBreakdown[c.category].achievedSum++;
          if (c.finalScore !== null) {
            categoryBreakdown[c.category].scoreSum += c.finalScore;
            categoryBreakdown[c.category].scoreCount++;
          }
        }
      }

      return {
        id: s.id,
        userId: s.user_id,
        studentIdNumber: s.student_id_number,
        name: s.name,
        email: s.email,
        avatarUrl: s.avatar_url,
        department: s.department,
        programme: s.programme,
        cohortYear: s.cohort_year,
        achievedCount,
        pendingCount,
        totalCompetencies: 20,
        earnedBadgesCount: activeBadges.length,
        earnedBadges: activeBadges.map(b => ({
          id: b.badgeId,
          name: b.name,
          title: b.title,
          badgeColor: b.badgeColor
        })),
        meanScore,
        totalSubmissions: subCount.count,
        competencies: comps.map(c => ({
          id: c.competencyId,
          name: c.name,
          category: c.category,
          finalScore: c.finalScore,
          cam: c.cam,
          csm: c.csm,
          status: c.status,
          intensityLevel: c.intensityLevel,
          isAchieved: c.isAchieved
        }))
      };
    });

    // Badge attainment counts with student list and requirement mappings
    const badgeAttainment: Record<string, {
      id: string;
      title: string;
      name: string;
      description: string;
      iconName: string;
      badgeColor: string;
      activeCount: number;
      requiredCompetencies: Array<{ id: string; name: string }>;
      earnedStudents: Array<{
        id: string;
        userId: string;
        studentIdNumber: string;
        name: string;
        email: string;
        avatarUrl?: string;
        programme: string;
        cohortYear: number;
        meanScore: number;
      }>;
    }> = {};

    for (const b of BADGE_DEFINITIONS) {
      const reqComps = db.prepare(`
        SELECT c.id, c.name
        FROM badge_competency_requirements r
        JOIN competencies c ON r.competency_id = c.id
        WHERE r.badge_id = ?
        ORDER BY c.id ASC
      `).all(b.id) as Array<{ id: string; name: string }>;

      badgeAttainment[b.id] = {
        id: b.id,
        title: b.title,
        name: b.name,
        description: b.description,
        iconName: b.icon_name,
        badgeColor: b.badge_color,
        activeCount: 0,
        requiredCompetencies: reqComps,
        earnedStudents: []
      };
    }

    for (const s of studentsList) {
      for (const b of s.earnedBadges) {
        if (badgeAttainment[b.id]) {
          badgeAttainment[b.id].activeCount++;
          badgeAttainment[b.id].earnedStudents.push({
            id: s.id,
            userId: s.userId,
            studentIdNumber: s.studentIdNumber,
            name: s.name,
            email: s.email,
            avatarUrl: s.avatarUrl,
            programme: s.programme,
            cohortYear: s.cohortYear,
            meanScore: s.meanScore
          });
        }
      }
    }

    // Query all evidence submissions with student info and mapped competencies
    const rawSubmissions = db.prepare(`
      SELECT
        e.id,
        e.student_id,
        e.title,
        e.category,
        e.description,
        e.evidence_url,
        e.reflection_summary,
        e.status,
        e.submitted_at,
        e.created_at,
        s.student_id_number,
        s.programme,
        u.name as student_name,
        u.email as student_email,
        u.avatar_url,
        (SELECT json_group_array(json_object('id', c.id, 'name', c.name))
         FROM evidence_competency_mappings m
         JOIN competencies c ON m.competency_id = c.id
         WHERE m.evidence_id = e.id) as competencies,
        (SELECT json_object('decision', r.decision, 'feedback', r.feedback, 'mentor_name', mu.name)
         FROM mentor_reviews r
         JOIN mentors m ON r.mentor_id = m.id
         JOIN users mu ON m.user_id = mu.id
         WHERE r.evidence_id = e.id
         ORDER BY r.reviewed_at DESC LIMIT 1) as latest_review
      FROM evidence_submissions e
      JOIN students s ON e.student_id = s.id
      JOIN users u ON s.user_id = u.id
      ${mentorFilter}
      ORDER BY e.submitted_at DESC, e.created_at DESC
    `).all(...params) as any[];

    const formattedEvidenceSubmissions = rawSubmissions.map(e => ({
      id: e.id,
      studentId: e.student_id,
      studentName: e.student_name,
      studentIdNumber: e.student_id_number,
      studentEmail: e.student_email,
      avatarUrl: e.avatar_url,
      programme: e.programme,
      title: e.title,
      category: e.category,
      description: e.description,
      evidenceUrl: e.evidence_url,
      reflectionSummary: e.reflection_summary,
      status: e.status,
      submittedAt: e.submitted_at || e.created_at,
      competencies: JSON.parse(e.competencies || '[]'),
      latestReview: e.latest_review ? JSON.parse(e.latest_review) : null
    }));

    // Group by category with student breakdowns
    const evidenceCategoriesMap: Record<string, {
      category: string;
      count: number;
      verifiedCount: number;
      students: Record<string, { id: string; studentIdNumber: string; name: string; avatarUrl?: string; count: number; artifacts: string[] }>;
      submissions: any[];
    }> = {};

    for (const ev of formattedEvidenceSubmissions) {
      if (!evidenceCategoriesMap[ev.category]) {
        evidenceCategoriesMap[ev.category] = {
          category: ev.category,
          count: 0,
          verifiedCount: 0,
          students: {},
          submissions: []
        };
      }
      evidenceCategoriesMap[ev.category].count++;
      if (ev.status === 'Published' || ev.status === 'Approved') {
        evidenceCategoriesMap[ev.category].verifiedCount++;
      }
      evidenceCategoriesMap[ev.category].submissions.push(ev);

      if (!evidenceCategoriesMap[ev.category].students[ev.studentId]) {
        evidenceCategoriesMap[ev.category].students[ev.studentId] = {
          id: ev.studentId,
          studentIdNumber: ev.studentIdNumber,
          name: ev.studentName,
          avatarUrl: ev.avatarUrl,
          count: 0,
          artifacts: []
        };
      }
      evidenceCategoriesMap[ev.category].students[ev.studentId].count++;
      evidenceCategoriesMap[ev.category].students[ev.studentId].artifacts.push(ev.title);
    }

    const evidenceCategories = Object.values(evidenceCategoriesMap).map(cat => ({
      category: cat.category,
      count: cat.count,
      verifiedCount: cat.verifiedCount,
      students: Object.values(cat.students),
      submissions: cat.submissions
    }));

    const verifiedEvidenceList = formattedEvidenceSubmissions.filter(
      e => e.status === 'Published' || e.status === 'Approved'
    );

    res.json({
      success: true,
      data: {
        reportingPeriod: 'Academic Year 2025–2026',
        cohortSize,
        disclaimerNotice: `Analytics calculated strictly from ${cohortSize} enrolled student records in the persistent database. No synthetic or extrapolated numbers are represented.`,
        competencyBreakdown: Object.entries(compAttainmentCounts).map(([id, val]) => ({
          id,
          name: val.name,
          category: val.category,
          achievedCount: val.achieved,
          pendingCount: val.pending,
          notAchievedCount: val.notAchieved,
          averageScore: val.validCount > 0 ? Number((val.avgScoreSum / val.validCount).toFixed(2)) : null
        })),
        categoryBreakdown: Object.entries(categoryBreakdown).map(([category, val]) => ({
          category,
          attainmentRatePct: val.totalPossible > 0 ? Number(((val.achievedSum / val.totalPossible) * 100).toFixed(1)) : 0,
          averageScore: val.scoreCount > 0 ? Number((val.scoreSum / val.scoreCount).toFixed(2)) : 0
        })),
        badgeBreakdown: Object.entries(badgeAttainment).map(([id, val]) => ({
          id,
          name: val.name,
          title: val.title,
          description: val.description,
          iconName: val.iconName,
          badgeColor: val.badgeColor,
          activeCount: val.activeCount,
          attainmentRatePct: cohortSize > 0 ? Number(((val.activeCount / cohortSize) * 100).toFixed(1)) : 0,
          requiredCompetencies: val.requiredCompetencies,
          earnedStudents: val.earnedStudents
        })),
        evidenceCategories,
        verifiedEvidenceList,
        allEvidenceList: formattedEvidenceSubmissions,
        studentsList
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// CSV Export for Entire Cohort
router.get('/admin/export/cohort-csv', (req: Request, res: Response) => {
  try {
    const students = db.prepare(`
      SELECT s.*, u.name, u.email
      FROM students s
      JOIN users u ON s.user_id = u.id
      ORDER BY s.student_id_number ASC
    `).all() as any[];

    // CSV Headers
    const headers = [
      'Student_ID_Number',
      'Student_Name',
      'Email',
      'Department',
      'Programme',
      'Cohort_Year',
      'Achieved_Competencies_Count',
      'Active_Badges_Count',
      'Mean_Competency_Score',
      'Total_Submissions',
      ...COMPETENCY_DEFINITIONS.map(c => `${c.id}_Score`),
      ...COMPETENCY_DEFINITIONS.map(c => `${c.id}_Status`),
      'Earned_Badges'
    ];

    const rows: string[] = [headers.join(',')];

    for (const s of students) {
      const comps = evaluateStudentCompetencies(s.id);
      const badges = evaluateStudentBadges(s.id, comps);
      const achievedCount = comps.filter(c => c.isAchieved).length;
      const activeBadges = badges.filter(b => b.status === 'Active').map(b => b.name);
      const validScores = comps.filter(c => c.finalScore !== null).map(c => c.finalScore as number);
      const meanScore = validScores.length > 0 ? (validScores.reduce((a, b) => a + b, 0) / validScores.length).toFixed(2) : '0.00';
      const subCount = db.prepare(`SELECT count(*) as count FROM evidence_submissions WHERE student_id = ?`).get(s.id) as { count: number };

      const compMap = new Map(comps.map(c => [c.competencyId, c]));

      const scores = COMPETENCY_DEFINITIONS.map(c => {
        const item = compMap.get(c.id);
        return item?.finalScore !== null && item?.finalScore !== undefined ? item.finalScore.toFixed(2) : 'N/A';
      });

      const statuses = COMPETENCY_DEFINITIONS.map(c => {
        const item = compMap.get(c.id);
        return item ? `"${item.status}"` : '"Not Evaluated"';
      });

      const row = [
        `"${s.student_id_number}"`,
        `"${s.name}"`,
        `"${s.email}"`,
        `"${s.department}"`,
        `"${s.programme}"`,
        s.cohort_year,
        achievedCount,
        activeBadges.length,
        meanScore,
        subCount.count,
        ...scores,
        ...statuses,
        `"${activeBadges.join('; ')}"`
      ];

      rows.push(row.join(','));
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="CSE_Cohort_Competency_Matrix.csv"');
    res.status(200).send(rows.join('\n'));
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Single Student Complete Profile Export
router.get('/admin/export/student/:id', (req: Request, res: Response) => {
  try {
    const studentId = req.params.id;
    const student = db.prepare(`
      SELECT s.*, u.name, u.email
      FROM students s
      JOIN users u ON s.user_id = u.id
      WHERE s.id = ? OR s.student_id_number = ?
    `).get(studentId, studentId) as any;

    if (!student) {
      return res.status(404).json({ success: false, error: 'Student not found' });
    }

    const comps = evaluateStudentCompetencies(student.id);
    const badges = evaluateStudentBadges(student.id, comps);
    const submissions = db.prepare(`
      SELECT id, title, category, status, submitted_at, reviewed_at, mentor_feedback
      FROM evidence_submissions
      WHERE student_id = ?
      ORDER BY submitted_at DESC
    `).all(student.id);

    const grades = db.prepare(`
      SELECT scg.*, c.code as course_code, c.name as course_name
      FROM student_course_grades scg
      JOIN courses c ON scg.course_id = c.id
      WHERE scg.student_id = ?
      ORDER BY scg.term ASC
    `).all(student.id);

    res.json({
      success: true,
      data: {
        student: {
          id: student.id,
          studentIdNumber: student.student_id_number,
          name: student.name,
          email: student.email,
          department: student.department,
          programme: student.programme,
          cohortYear: student.cohort_year
        },
        competencies: comps,
        badges,
        submissions,
        academicGrades: grades,
        exportedAt: new Date().toISOString()
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Run live Acceptance Tests suite
router.get('/admin/run-acceptance-tests', (req: Request, res: Response) => {
  try {
    const report = runAcceptanceTests();
    const passedCount = report.filter(r => r.passed).length;
    res.json({
      success: true,
      data: {
        totalTests: report.length,
        passedCount,
        failedCount: report.length - passedCount,
        allPassed: passedCount === report.length,
        reports: report
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});
