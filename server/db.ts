import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const DB_PATH = path.join(DB_DIR, 'digital_twin.db');
export const db = new Database(DB_PATH);

// Enable foreign keys and WAL mode for reliability
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');

export function initDatabase() {
  db.exec(`
    -- 1. Users table
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student', 'mentor', 'admin', 'recruiter')),
      avatar_url TEXT,
      created_at TEXT NOT NULL
    );

    -- 2. Mentors table
    CREATE TABLE IF NOT EXISTS mentors (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      faculty_id_number TEXT UNIQUE NOT NULL,
      department TEXT NOT NULL DEFAULT 'Computer Science & Engineering',
      designation TEXT NOT NULL DEFAULT 'Associate Professor'
    );

    -- 3. Students table
    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      student_id_number TEXT UNIQUE NOT NULL,
      department TEXT NOT NULL DEFAULT 'Computer Science & Engineering',
      programme TEXT NOT NULL DEFAULT 'B.Tech CSE',
      cohort_year INTEGER NOT NULL DEFAULT 2023,
      mentor_id TEXT REFERENCES mentors(id),
      public_profile_enabled INTEGER NOT NULL DEFAULT 1,
      public_share_token TEXT UNIQUE NOT NULL
    );

    -- 4. Competencies Master (Exact 20 C01-C20)
    CREATE TABLE IF NOT EXISTS competencies (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- 5. Courses Master
    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      credits INTEGER NOT NULL DEFAULT 4,
      semester INTEGER NOT NULL
    );

    -- 6. Course to Competency Mappings (Max 4 per course)
    CREATE TABLE IF NOT EXISTS course_competency_mappings (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      competency_id TEXT NOT NULL REFERENCES competencies(id) ON DELETE CASCADE,
      weight REAL NOT NULL DEFAULT 1.0,
      UNIQUE(course_id, competency_id)
    );

    -- 7. Academic Scores
    CREATE TABLE IF NOT EXISTS academic_scores (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      score REAL NOT NULL, -- 0.0 to 10.0 scale
      grade TEXT NOT NULL,
      term TEXT NOT NULL,
      academic_year TEXT NOT NULL,
      imported_at TEXT NOT NULL,
      provenance TEXT NOT NULL,
      UNIQUE(student_id, course_id)
    );

    -- 8. Evidence Submissions (Skill Matrix)
    CREATE TABLE IF NOT EXISTS evidence_submissions (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('Internship', 'Project', 'Contest / Hackathon', 'Global Certification')),
      description TEXT NOT NULL,
      evidence_url TEXT,
      document_name TEXT,
      reflection_summary TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Draft', 'Submitted', 'Under Mentor Review', 'Approved', 'Changes Requested', 'Rejected', 'AI Evaluation Pending', 'Interview in Progress', 'Evaluated', 'Published')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      submitted_at TEXT
    );

    -- 9. Evidence to Competency Mappings (Max 4 per submission)
    CREATE TABLE IF NOT EXISTS evidence_competency_mappings (
      id TEXT PRIMARY KEY,
      evidence_id TEXT NOT NULL REFERENCES evidence_submissions(id) ON DELETE CASCADE,
      competency_id TEXT NOT NULL REFERENCES competencies(id) ON DELETE CASCADE,
      UNIQUE(evidence_id, competency_id)
    );

    -- 10. Mentor Reviews
    CREATE TABLE IF NOT EXISTS mentor_reviews (
      id TEXT PRIMARY KEY,
      evidence_id TEXT UNIQUE NOT NULL REFERENCES evidence_submissions(id) ON DELETE CASCADE,
      mentor_id TEXT NOT NULL REFERENCES mentors(id),
      decision TEXT NOT NULL CHECK(decision IN ('Approved', 'Changes Requested', 'Rejected')),
      feedback TEXT NOT NULL,
      competency_validation_notes TEXT,
      reviewed_at TEXT NOT NULL
    );

    -- 11. AI Interview Sessions
    CREATE TABLE IF NOT EXISTS ai_interview_sessions (
      id TEXT PRIMARY KEY,
      evidence_id TEXT UNIQUE NOT NULL REFERENCES evidence_submissions(id) ON DELETE CASCADE,
      student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK(status IN ('pending', 'in_progress', 'completed', 'reviewed')),
      current_question_index INTEGER NOT NULL DEFAULT 0,
      total_questions INTEGER NOT NULL DEFAULT 4,
      ai_model TEXT NOT NULL DEFAULT 'gemini-3.8-flash',
      started_at TEXT NOT NULL,
      completed_at TEXT
    );

    -- 12. Interview Questions
    CREATE TABLE IF NOT EXISTS ai_interview_questions (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES ai_interview_sessions(id) ON DELETE CASCADE,
      question_index INTEGER NOT NULL,
      competency_id TEXT NOT NULL REFERENCES competencies(id),
      question_text TEXT NOT NULL,
      context_hint TEXT,
      rubric_focus TEXT NOT NULL
    );

    -- 13. Student Interview Answers
    CREATE TABLE IF NOT EXISTS ai_interview_answers (
      id TEXT PRIMARY KEY,
      question_id TEXT UNIQUE NOT NULL REFERENCES ai_interview_questions(id) ON DELETE CASCADE,
      session_id TEXT NOT NULL REFERENCES ai_interview_sessions(id) ON DELETE CASCADE,
      answer_text TEXT NOT NULL,
      submitted_at TEXT NOT NULL
    );

    -- 14. Competency Evaluations (AI Scoring with 5-point Rubric)
    CREATE TABLE IF NOT EXISTS competency_evaluations (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES ai_interview_sessions(id) ON DELETE CASCADE,
      evidence_id TEXT NOT NULL REFERENCES evidence_submissions(id) ON DELETE CASCADE,
      student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      competency_id TEXT NOT NULL REFERENCES competencies(id) ON DELETE CASCADE,
      score REAL NOT NULL, -- 0.0 to 10.0 scale
      rubric_conceptual REAL NOT NULL,
      rubric_application REAL NOT NULL,
      rubric_reasoning REAL NOT NULL,
      rubric_problem_solving REAL NOT NULL,
      rubric_evidence_depth REAL NOT NULL,
      rationale TEXT NOT NULL,
      evaluated_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'valid' CHECK(status IN ('valid', 'disputed', 'revised', 'overridden')),
      UNIQUE(evidence_id, competency_id)
    );

    -- 15. Historical Snapshots
    CREATE TABLE IF NOT EXISTS competency_score_snapshots (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      competency_id TEXT NOT NULL REFERENCES competencies(id) ON DELETE CASCADE,
      cam REAL,
      csm REAL,
      final_score REAL,
      is_achieved INTEGER NOT NULL,
      intensity_level TEXT NOT NULL,
      valid_skill_count INTEGER NOT NULL,
      calculation_reason TEXT NOT NULL,
      timestamp TEXT NOT NULL
    );

    -- 16. Badge Definitions (10 Core Industry Badges)
    CREATE TABLE IF NOT EXISTS badge_definitions (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      icon_name TEXT NOT NULL,
      badge_color TEXT NOT NULL
    );

    -- 17. Badge Competency Requirements
    CREATE TABLE IF NOT EXISTS badge_competency_requirements (
      id TEXT PRIMARY KEY,
      badge_id TEXT NOT NULL REFERENCES badge_definitions(id) ON DELETE CASCADE,
      competency_id TEXT NOT NULL REFERENCES competencies(id) ON DELETE CASCADE,
      UNIQUE(badge_id, competency_id)
    );

    -- 18. Student Badge Statuses
    CREATE TABLE IF NOT EXISTS student_badge_statuses (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      badge_id TEXT NOT NULL REFERENCES badge_definitions(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK(status IN ('Active', 'Pending', 'Locked')),
      unmet_competencies TEXT NOT NULL DEFAULT '[]',
      earned_at TEXT,
      updated_at TEXT NOT NULL,
      status_reason TEXT NOT NULL,
      UNIQUE(student_id, badge_id)
    );

    -- 19. Public Profile Settings
    CREATE TABLE IF NOT EXISTS public_profile_settings (
      student_id TEXT PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
      is_public INTEGER NOT NULL DEFAULT 1,
      show_badges INTEGER NOT NULL DEFAULT 1,
      show_achieved_competencies INTEGER NOT NULL DEFAULT 1,
      show_approved_evidence INTEGER NOT NULL DEFAULT 1,
      show_project_links INTEGER NOT NULL DEFAULT 1,
      last_updated TEXT NOT NULL
    );

    -- 20. Student Review Requests
    CREATE TABLE IF NOT EXISTS review_requests (
      id TEXT PRIMARY KEY,
      evaluation_id TEXT NOT NULL REFERENCES competency_evaluations(id) ON DELETE CASCADE,
      student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'accepted', 'rejected')),
      mentor_response TEXT,
      created_at TEXT NOT NULL,
      resolved_at TEXT
    );

    -- 21. Audit Log Table
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      action_type TEXT NOT NULL,
      actor_id TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      target_id TEXT,
      details TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    -- 22. System Application Settings
    CREATE TABLE IF NOT EXISTS application_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      description TEXT,
      updated_at TEXT NOT NULL
    );

    -- 23. Real-Time System Notifications
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      target_id TEXT,
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);

  // Safe migration for existing SQLite database files
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type TEXT NOT NULL,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        target_id TEXT,
        read INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
    `);
    const questionCols = db.prepare("PRAGMA table_info(ai_interview_questions)").all() as Array<{ name: string }>;
    if (!questionCols.some(c => c.name === 'context_hint')) {
      db.prepare("ALTER TABLE ai_interview_questions ADD COLUMN context_hint TEXT").run();
    }

    // Migration for 2nd faculty mentor (Dr. Shalini Sundaram) and 50/50 student cohort distribution
    const existingShalini = db.prepare("SELECT id FROM users WHERE id = 'usr_mnt_shalini'").get();
    if (!existingShalini) {
      db.prepare(`
        INSERT INTO users (id, email, name, role, avatar_url, created_at)
        VALUES ('usr_mnt_shalini', 'shalini.sundaram@institution.edu', 'Dr. Shalini Sundaram', 'mentor', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150', datetime('now'))
      `).run();
    }
    const existingMentorShalini = db.prepare("SELECT id FROM mentors WHERE id = 'mnt_shalini'").get();
    if (!existingMentorShalini) {
      db.prepare(`
        INSERT INTO mentors (id, user_id, faculty_id_number, department, designation)
        VALUES ('mnt_shalini', 'usr_mnt_shalini', 'FAC-CSE-043', 'Computer Science & Engineering', 'Associate Professor & Systems Lead')
      `).run();
    }

    // Reconcile 5 students per faculty mentor
    db.prepare(`
      UPDATE students SET mentor_id = 'mnt_ramesh'
      WHERE id IN ('std_arjun', 'std_priya', 'std_rohan', 'std_ananya', 'std_siddharth')
    `).run();
    db.prepare(`
      UPDATE students SET mentor_id = 'mnt_shalini'
      WHERE id IN ('std_sneha', 'std_vikram', 'std_divya', 'std_aditya', 'std_meera')
    `).run();
  } catch (migErr) {
    console.warn('Migration warning:', migErr);
  }

  seedInitialData();
}

export const COMPETENCY_DEFINITIONS = [
  { id: 'C01', name: 'Programming Proficiency', category: 'Core Computing', description: 'Fluency in core language semantics, idioms, memory management, and clean modular coding across imperative and declarative paradigms.' },
  { id: 'C02', name: 'Data Structures and Algorithms', category: 'Core Computing', description: 'Design, rigorous asymptotic analysis, and empirical benchmarking of fundamental structures, search, sorting, and algorithmic graph traversals.' },
  { id: 'C03', name: 'Computational and Logical Problem-Solving', category: 'Core Computing', description: 'Decomposition of complex computational tasks into mathematical invariants, recursive relations, and logically verified algorithmic proofs.' },
  { id: 'C04', name: 'Object-Oriented Design and Software Architecture', category: 'Software Engineering', description: 'Application of SOLID principles, structural and behavioral design patterns, loose coupling, and domain-driven architectural patterns.' },
  { id: 'C05', name: 'Software Development and Version Control', category: 'Software Engineering', description: 'Production SDLC practices, Git workflows, branch protection, CI/CD pipeline automation, and structured pull request reviews.' },
  { id: 'C06', name: 'Software Testing and Quality Assurance', category: 'Software Engineering', description: 'Unit testing, mutation testing, integration test harnesses, automated contract verification, and fault-injection chaos testing.' },
  { id: 'C07', name: 'Database and Data Management', category: 'Data & Systems', description: 'Relational schema normalization (3NF/BCNF), SQL query optimization, transactions, ACID guarantees, and document/NoSQL persistence models.' },
  { id: 'C08', name: 'Operating Systems and Systems Fundamentals', category: 'Data & Systems', description: 'Kernel process scheduling, POSIX threads, memory paging/virtual memory, file descriptors, interrupt vectors, and lock-free synchronization.' },
  { id: 'C09', name: 'Computer Networks and Communication Protocols', category: 'Data & Systems', description: 'OSI and TCP/IP protocol stacks, socket programming, flow control, TLS handshakes, HTTP/2 multiplexing, and routing algorithms.' },
  { id: 'C10', name: 'Web and API Development', category: 'Application Engineering', description: 'Full-stack application architecture, RESTful API design, state management, client-server security, and modern web frameworks.' },
  { id: 'C11', name: 'Cloud Computing and DevOps', category: 'Application Engineering', description: 'Infrastructure as Code, container orchestration (Docker/Kubernetes), microservice decomposition, and cloud provider resources.' },
  { id: 'C12', name: 'Artificial Intelligence and Machine Learning', category: 'Intelligence & Analytics', description: 'Supervised and unsupervised models, neural architectures, loss function optimization, hyperparameter tuning, and model evaluation.' },
  { id: 'C13', name: 'Data Analytics and Statistical Reasoning', category: 'Intelligence & Analytics', description: 'Statistical hypothesis testing, exploratory data analysis, distribution fitting, feature engineering, and empirical inference.' },
  { id: 'C14', name: 'Cybersecurity and Secure Coding', category: 'Security & Systems', description: 'Threat modeling (STRIDE), mitigation of OWASP Top 10 vulnerabilities, cryptography, identity federation, and secure memory access.' },
  { id: 'C15', name: 'Distributed Systems and Scalable Computing', category: 'Security & Systems', description: 'CAP theorem, consensus algorithms (Raft/Paxos), partition handling, event streams, RPC protocols, and horizontal scaling.' },
  { id: 'C16', name: 'Software Usability and User-Centred Design', category: 'Human-Centered', description: 'WCAG accessibility compliance, information hierarchy, user journey mapping, ergonomic UI interactions, and UX usability heuristics.' },
  { id: 'C17', name: 'Emerging Technology and Technical Adaptability', category: 'Innovation & Research', description: 'Rapid assimilation of cutting-edge frameworks, generative models, WebAssembly, and novel architectural paradigms.' },
  { id: 'C18', name: 'Communication and Technical Documentation', category: 'Professional & Conduct', description: 'Rigorous engineering design specifications, architectural decision records (ADRs), API references, and stakeholder documentation.' },
  { id: 'C19', name: 'Teamwork, Collaboration, and Professional Conduct', category: 'Professional & Conduct', description: 'Constructive code reviews, peer mentorship, agile sprint rituals, cross-functional collaboration, and professional ethics.' },
  { id: 'C20', name: 'Project Execution, Critical Thinking, and Continuous Improvement', category: 'Professional & Conduct', description: 'End-to-end delivery of complex technical initiatives, milestone tracking, risk mitigation, and iterative engineering refinement.' }
];

export const BADGE_DEFINITIONS = [
  { id: 'B01', name: 'CodeForge', title: 'Core Software Craftsmanship Specialist', description: 'Demonstrated mastery across foundational programming, algorithmic complexity, object-oriented design, and professional version control.', icon_name: 'Terminal', badge_color: 'amber', required: ['C01', 'C02', 'C04', 'C05'] },
  { id: 'B02', name: 'DataNova', title: 'Data Systems & Intelligent Analytics Engineer', description: 'Rigorous capability in database architectures, computational algorithms, statistical reasoning, and artificial intelligence.', icon_name: 'Database', badge_color: 'indigo', required: ['C01', 'C02', 'C07', 'C12', 'C13'] },
  { id: 'B03', name: 'WebWeaver', title: 'Full-Stack Web Architecture & Interface Developer', description: 'Holistic proficiency bridging client-server design, database persistence, RESTful APIs, and ergonomic user-centred design.', icon_name: 'Globe', badge_color: 'cyan', required: ['C01', 'C04', 'C07', 'C10', 'C16'] },
  { id: 'B04', name: 'CloudPilot', title: 'Distributed Systems & Cloud Infrastructure Specialist', description: 'Expertise across low-level operating system fundamentals, network protocols, containerized DevOps, and resilient distributed architectures.', icon_name: 'Cloud', badge_color: 'sky', required: ['C05', 'C08', 'C09', 'C11', 'C15'] },
  { id: 'B05', name: 'CyberShield', title: 'Secure Systems & Cyber Resilience Engineer', description: 'Robust defenses spanning secure coding practices, cryptographic protocols, systems programming, and network vulnerability mitigation.', icon_name: 'Shield', badge_color: 'emerald', required: ['C05', 'C08', 'C09', 'C14', 'C15'] },
  { id: 'B06', name: 'TestCraft', title: 'Software Quality, Automation & Verification Specialist', description: 'Exceptional discipline in automated testing pipelines, mutation analysis, formal invariant verification, and rigorous project execution.', icon_name: 'CheckCircle', badge_color: 'blue', required: ['C01', 'C04', 'C05', 'C06', 'C20'] },
  { id: 'B07', name: 'DeployX', title: 'DevOps & Platform Engineering Specialist', description: 'Continuous integration, platform telemetry, containerization, resilient networks, and operational stability.', icon_name: 'Cpu', badge_color: 'orange', required: ['C05', 'C06', 'C08', 'C09', 'C11', 'C15'] },
  { id: 'B08', name: 'IntelliBuild', title: 'AI Application & Intelligent Systems Developer', description: 'End-to-end integration of AI/ML models into user-facing web applications with scalable architectures.', icon_name: 'Bot', badge_color: 'violet', required: ['C01', 'C04', 'C10', 'C12', 'C13', 'C16'] },
  { id: 'B09', name: 'PixelCraft', title: 'UI/UX & Digital Product Designer', description: 'Crafting accessible, human-centric software experiences with comprehensive design systems and documentation.', icon_name: 'Palette', badge_color: 'rose', required: ['C10', 'C16', 'C18', 'C20'] },
  { id: 'B10', name: 'ImpactCatalyst', title: 'Professional Innovation & Project Leader', description: 'Exemplary project execution, collaborative agility, clear technical communication, and engineering leadership.', icon_name: 'Award', badge_color: 'teal', required: ['C03', 'C17', 'C18', 'C19', 'C20'] }
];

export const INITIAL_COURSES = [
  { id: 'CS101', code: 'CS101', name: 'Introduction to Computing & Problem Solving', credits: 4, semester: 1, competencies: ['C01', 'C03'] },
  { id: 'CS201', code: 'CS201', name: 'Data Structures and Algorithms', credits: 4, semester: 2, competencies: ['C01', 'C02', 'C03'] },
  { id: 'CS202', code: 'CS202', name: 'Object-Oriented Programming & Design Patterns', credits: 4, semester: 3, competencies: ['C01', 'C04', 'C05'] },
  { id: 'CS301', code: 'CS301', name: 'Database Management Systems', credits: 4, semester: 4, competencies: ['C07', 'C05', 'C13'] },
  { id: 'CS302', code: 'CS302', name: 'Operating Systems & Concurrency', credits: 4, semester: 4, competencies: ['C08', 'C01', 'C15'] },
  { id: 'CS303', code: 'CS303', name: 'Computer Networks & Internet Protocols', credits: 4, semester: 5, competencies: ['C09', 'C14', 'C15'] },
  { id: 'CS304', code: 'CS304', name: 'Software Engineering & Agile Testing', credits: 4, semester: 5, competencies: ['C05', 'C06', 'C18', 'C19'] },
  { id: 'CS305', code: 'CS305', name: 'Human-Computer Interaction & UI Engineering', credits: 4, semester: 5, competencies: ['C10', 'C16', 'C18'] },
  { id: 'CS401', code: 'CS401', name: 'Web Architecture & Distributed APIs', credits: 4, semester: 6, competencies: ['C10', 'C11', 'C16'] },
  { id: 'CS402', code: 'CS402', name: 'Artificial Intelligence & Machine Learning', credits: 4, semester: 6, competencies: ['C12', 'C13', 'C03'] },
  { id: 'CS403', code: 'CS403', name: 'Information Security & Cryptography', credits: 4, semester: 7, competencies: ['C14', 'C08', 'C09'] },
  { id: 'CS405', code: 'CS405', name: 'Emerging Technologies & Modern Systems Paradigms', credits: 4, semester: 7, competencies: ['C17', 'C11', 'C15'] },
  { id: 'CS499', code: 'CS499', name: 'Capstone Engineering Project', credits: 6, semester: 8, competencies: ['C18', 'C19', 'C20', 'C05'] }
];

function seedInitialData() {
  const countUsers = db.prepare('SELECT count(*) as count FROM users').get() as { count: number };
  if (countUsers.count > 0) return;

  const now = new Date().toISOString();

  // 1. Insert Competencies
  const insertComp = db.prepare(`
    INSERT INTO competencies (id, name, description, category, updated_at)
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const c of COMPETENCY_DEFINITIONS) {
    insertComp.run(c.id, c.name, c.description, c.category, now);
  }

  // 2. Insert Badge Definitions & Requirements
  const insertBadge = db.prepare(`
    INSERT INTO badge_definitions (id, name, title, description, icon_name, badge_color)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const insertBadgeReq = db.prepare(`
    INSERT INTO badge_competency_requirements (id, badge_id, competency_id)
    VALUES (?, ?, ?)
  `);

  for (const b of BADGE_DEFINITIONS) {
    insertBadge.run(b.id, b.name, b.title, b.description, b.icon_name, b.badge_color);
    for (const reqComp of b.required) {
      insertBadgeReq.run(`${b.id}_${reqComp}`, b.id, reqComp);
    }
  }

  // 3. Insert Courses and Course Competency Mappings
  const insertCourse = db.prepare(`
    INSERT INTO courses (id, code, name, credits, semester)
    VALUES (?, ?, ?, ?, ?)
  `);
  const insertCourseMap = db.prepare(`
    INSERT INTO course_competency_mappings (id, course_id, competency_id, weight)
    VALUES (?, ?, ?, 1.0)
  `);

  for (const crs of INITIAL_COURSES) {
    insertCourse.run(crs.id, crs.code, crs.name, crs.credits, crs.semester);
    for (const compId of crs.competencies) {
      insertCourseMap.run(`${crs.id}_${compId}`, crs.id, compId);
    }
  }

  // 4. Insert Default Users for 4 roles
  const insertUser = db.prepare(`
    INSERT INTO users (id, email, name, role, avatar_url, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  // Mentors (Dr. Ramesh Nair & Dr. Shalini Sundaram)
  insertUser.run('usr_mnt_ramesh', 'ramesh.nair@institution.edu', 'Dr. Ramesh Nair', 'mentor', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', now);
  insertUser.run('usr_mnt_shalini', 'shalini.sundaram@institution.edu', 'Dr. Shalini Sundaram', 'mentor', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150', now);
  // Admin (Prof. Sarah Jenkins / Dean Office)
  insertUser.run('usr_adm_dean', 'admin.cse@institution.edu', 'Prof. Sarah Jenkins (Head of Dept)', 'admin', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150', now);
  // Recruiter (Elena Vance)
  insertUser.run('usr_rec_elena', 'elena.vance@techrecruiter.com', 'Elena Vance (Lead Talent Partner)', 'recruiter', 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150', now);

  // 10 Distinct Students
  const STUDENTS_DATA = [
    { uid: 'usr_std_arjun', sid: 'std_arjun', email: 'arjun.sharma@institution.edu', name: 'Arjun Sharma', idNum: 'CSE-2023-0142', token: 'pub-arjun-0142', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', mentorId: 'mnt_ramesh' },
    { uid: 'usr_std_priya', sid: 'std_priya', email: 'priya.patel@institution.edu', name: 'Priya Patel', idNum: 'CSE-2023-0205', token: 'pub-priya-0205', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150', mentorId: 'mnt_ramesh' },
    { uid: 'usr_std_rohan', sid: 'std_rohan', email: 'rohan.verma@institution.edu', name: 'Rohan Verma', idNum: 'CSE-2023-0089', token: 'pub-rohan-0089', avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150', mentorId: 'mnt_ramesh' },
    { uid: 'usr_std_ananya', sid: 'std_ananya', email: 'ananya.iyer@institution.edu', name: 'Ananya Iyer', idNum: 'CSE-2023-0312', token: 'pub-ananya-0312', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', mentorId: 'mnt_ramesh' },
    { uid: 'usr_std_siddharth', sid: 'std_siddharth', email: 'siddharth.roy@institution.edu', name: 'Siddharth Roy', idNum: 'CSE-2023-0177', token: 'pub-siddharth-0177', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150', mentorId: 'mnt_ramesh' },
    { uid: 'usr_std_sneha', sid: 'std_sneha', email: 'sneha.kulkarni@institution.edu', name: 'Sneha Kulkarni', idNum: 'CSE-2023-0045', token: 'pub-sneha-0045', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150', mentorId: 'mnt_shalini' },
    { uid: 'usr_std_vikram', sid: 'std_vikram', email: 'vikram.mehta@institution.edu', name: 'Vikram Mehta', idNum: 'CSE-2023-0290', token: 'pub-vikram-0290', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', mentorId: 'mnt_shalini' },
    { uid: 'usr_std_divya', sid: 'std_divya', email: 'divya.nair@institution.edu', name: 'Divya Nair', idNum: 'CSE-2023-0118', token: 'pub-divya-0118', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150', mentorId: 'mnt_shalini' },
    { uid: 'usr_std_aditya', sid: 'std_aditya', email: 'aditya.joshi@institution.edu', name: 'Aditya Joshi', idNum: 'CSE-2023-0234', token: 'pub-aditya-0234', avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150', mentorId: 'mnt_shalini' },
    { uid: 'usr_std_meera', sid: 'std_meera', email: 'meera.krishnan@institution.edu', name: 'Meera Krishnan', idNum: 'CSE-2023-0160', token: 'pub-meera-0160', avatar: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=150', mentorId: 'mnt_shalini' }
  ];

  for (const st of STUDENTS_DATA) {
    insertUser.run(st.uid, st.email, st.name, 'student', st.avatar, now);
  }

  // 5. Insert Mentors & Students records (5 students per mentor)
  db.prepare(`
    INSERT INTO mentors (id, user_id, faculty_id_number, department, designation)
    VALUES ('mnt_ramesh', 'usr_mnt_ramesh', 'FAC-CSE-042', 'Computer Science & Engineering', 'Professor & Senior Academic Mentor'),
           ('mnt_shalini', 'usr_mnt_shalini', 'FAC-CSE-043', 'Computer Science & Engineering', 'Associate Professor & Systems Lead')
  `).run();

  const insertStudent = db.prepare(`
    INSERT INTO students (id, user_id, student_id_number, department, programme, cohort_year, mentor_id, public_profile_enabled, public_share_token)
    VALUES (?, ?, ?, 'Computer Science & Engineering', 'B.Tech CSE', 2023, ?, 1, ?)
  `);

  const insertPublicSettings = db.prepare(`
    INSERT INTO public_profile_settings (student_id, is_public, show_badges, show_achieved_competencies, show_approved_evidence, show_project_links, last_updated)
    VALUES (?, 1, 1, 1, 1, 1, ?)
  `);

  for (const st of STUDENTS_DATA) {
    insertStudent.run(st.sid, st.uid, st.idNum, st.mentorId, st.token);
    insertPublicSettings.run(st.sid, now);
  }

  // 6. Seed Academic Course Scores with genuine provenance
  const insertScore = db.prepare(`
    INSERT INTO academic_scores (id, student_id, course_id, score, grade, term, academic_year, imported_at, provenance)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Scores for Student 1: Arjun Sharma (Strong Core & Web)
  insertScore.run('sc_arj_101', 'std_arjun', 'CS101', 9.2, 'O', 'Semester 1', '2023-24', now, 'University ERP Official Transcript Batch-23A');
  insertScore.run('sc_arj_201', 'std_arjun', 'CS201', 8.8, 'A+', 'Semester 2', '2023-24', now, 'University ERP Official Transcript Batch-23A');
  insertScore.run('sc_arj_202', 'std_arjun', 'CS202', 8.5, 'A+', 'Semester 3', '2024-25', now, 'University ERP Official Transcript Batch-24A');
  insertScore.run('sc_arj_301', 'std_arjun', 'CS301', 8.7, 'A+', 'Semester 4', '2024-25', now, 'University ERP Official Transcript Batch-24B');
  insertScore.run('sc_arj_302', 'std_arjun', 'CS302', 8.0, 'A', 'Semester 4', '2024-25', now, 'University ERP Official Transcript Batch-24B');
  insertScore.run('sc_arj_304', 'std_arjun', 'CS304', 9.0, 'O', 'Semester 5', '2025-26', now, 'University ERP Official Transcript Batch-25A');
  insertScore.run('sc_arj_305', 'std_arjun', 'CS305', 8.5, 'A+', 'Semester 5', '2025-26', now, 'University ERP Official Transcript Batch-25A');
  insertScore.run('sc_arj_401', 'std_arjun', 'CS401', 8.6, 'A+', 'Semester 6', '2025-26', now, 'University ERP Official Transcript Batch-25B');

  // Scores for Student 2: Ananya Iyer (AI, Data Science & Intelligent Web)
  insertScore.run('sc_ana_101', 'std_ananya', 'CS101', 9.0, 'O', 'Semester 1', '2023-24', now, 'University ERP Official Transcript Batch-23A');
  insertScore.run('sc_ana_201', 'std_ananya', 'CS201', 9.2, 'O', 'Semester 2', '2023-24', now, 'University ERP Official Transcript Batch-23A');
  insertScore.run('sc_ana_202', 'std_ananya', 'CS202', 8.9, 'A+', 'Semester 3', '2024-25', now, 'University ERP Official Transcript Batch-24A');
  insertScore.run('sc_ana_301', 'std_ananya', 'CS301', 8.9, 'A+', 'Semester 4', '2024-25', now, 'University ERP Official Transcript Batch-24B');
  insertScore.run('sc_ana_305', 'std_ananya', 'CS305', 8.8, 'A+', 'Semester 5', '2025-26', now, 'University ERP Official Transcript Batch-25A');
  insertScore.run('sc_ana_401', 'std_ananya', 'CS401', 8.9, 'A+', 'Semester 6', '2025-26', now, 'University ERP Official Transcript Batch-25B');
  insertScore.run('sc_ana_402', 'std_ananya', 'CS402', 9.4, 'O', 'Semester 6', '2025-26', now, 'University ERP Official Transcript Batch-25B');
  insertScore.run('sc_ana_405', 'std_ananya', 'CS405', 9.1, 'O', 'Semester 7', '2026-27', now, 'University ERP Official Transcript Batch-26A');

  // Scores for Student 3: Rohan Verma (Systems, Cloud, DevOps)
  insertScore.run('sc_roh_101', 'std_rohan', 'CS101', 8.4, 'A+', 'Semester 1', '2023-24', now, 'University ERP Official Transcript Batch-23A');
  insertScore.run('sc_roh_201', 'std_rohan', 'CS201', 8.6, 'A+', 'Semester 2', '2023-24', now, 'University ERP Official Transcript Batch-23A');
  insertScore.run('sc_roh_202', 'std_rohan', 'CS202', 8.7, 'A+', 'Semester 3', '2024-25', now, 'University ERP Official Transcript Batch-24A');
  insertScore.run('sc_roh_302', 'std_rohan', 'CS302', 9.1, 'O', 'Semester 4', '2024-25', now, 'University ERP Official Transcript Batch-24B');
  insertScore.run('sc_roh_303', 'std_rohan', 'CS303', 8.9, 'A+', 'Semester 5', '2025-26', now, 'University ERP Official Transcript Batch-25A');
  insertScore.run('sc_roh_304', 'std_rohan', 'CS304', 8.8, 'A+', 'Semester 5', '2025-26', now, 'University ERP Official Transcript Batch-25A');
  insertScore.run('sc_roh_401', 'std_rohan', 'CS401', 8.5, 'A+', 'Semester 6', '2025-26', now, 'University ERP Official Transcript Batch-25B');
  insertScore.run('sc_roh_405', 'std_rohan', 'CS405', 8.8, 'A+', 'Semester 7', '2026-27', now, 'University ERP Official Transcript Batch-26A');

  // Scores for Student 4: Divya Nair (Cybersecurity & Resilient Systems)
  insertScore.run('sc_div_101', 'std_divya', 'CS101', 8.9, 'A+', 'Semester 1', '2023-24', now, 'University ERP Official Transcript Batch-23A');
  insertScore.run('sc_div_201', 'std_divya', 'CS201', 8.4, 'A+', 'Semester 2', '2023-24', now, 'University ERP Official Transcript Batch-23A');
  insertScore.run('sc_div_202', 'std_divya', 'CS202', 8.5, 'A+', 'Semester 3', '2024-25', now, 'University ERP Official Transcript Batch-24A');
  insertScore.run('sc_div_302', 'std_divya', 'CS302', 8.6, 'A+', 'Semester 4', '2024-25', now, 'University ERP Official Transcript Batch-24B');
  insertScore.run('sc_div_303', 'std_divya', 'CS303', 9.0, 'O', 'Semester 5', '2025-26', now, 'University ERP Official Transcript Batch-25A');
  insertScore.run('sc_div_403', 'std_divya', 'CS403', 9.2, 'O', 'Semester 7', '2026-27', now, 'University ERP Official Transcript Batch-26A');
  insertScore.run('sc_div_405', 'std_divya', 'CS405', 8.7, 'A+', 'Semester 7', '2026-27', now, 'University ERP Official Transcript Batch-26A');

  // Scores for Student 5: Sneha Kulkarni (Full-Stack & Human-Centered UX)
  insertScore.run('sc_sne_101', 'std_sneha', 'CS101', 8.5, 'A+', 'Semester 1', '2023-24', now, 'University ERP Official Transcript Batch-23A');
  insertScore.run('sc_sne_202', 'std_sneha', 'CS202', 8.7, 'A+', 'Semester 3', '2024-25', now, 'University ERP Official Transcript Batch-24A');
  insertScore.run('sc_sne_301', 'std_sneha', 'CS301', 8.6, 'A+', 'Semester 4', '2024-25', now, 'University ERP Official Transcript Batch-24B');
  insertScore.run('sc_sne_304', 'std_sneha', 'CS304', 8.8, 'A+', 'Semester 5', '2025-26', now, 'University ERP Official Transcript Batch-25A');
  insertScore.run('sc_sne_305', 'std_sneha', 'CS305', 9.2, 'O', 'Semester 5', '2025-26', now, 'University ERP Official Transcript Batch-25A');
  insertScore.run('sc_sne_401', 'std_sneha', 'CS401', 9.0, 'O', 'Semester 6', '2025-26', now, 'University ERP Official Transcript Batch-25B');
  insertScore.run('sc_sne_499', 'std_sneha', 'CS499', 9.1, 'O', 'Semester 8', '2026-27', now, 'University ERP Official Transcript Batch-26B');

  // Scores for Student 6: Meera Krishnan (Innovation, Adaptability & Team Leadership)
  insertScore.run('sc_mee_101', 'std_meera', 'CS101', 9.1, 'O', 'Semester 1', '2023-24', now, 'University ERP Official Transcript Batch-23A');
  insertScore.run('sc_mee_201', 'std_meera', 'CS201', 9.0, 'O', 'Semester 2', '2023-24', now, 'University ERP Official Transcript Batch-23A');
  insertScore.run('sc_mee_304', 'std_meera', 'CS304', 9.2, 'O', 'Semester 5', '2025-26', now, 'University ERP Official Transcript Batch-25A');
  insertScore.run('sc_mee_402', 'std_meera', 'CS402', 9.3, 'O', 'Semester 6', '2025-26', now, 'University ERP Official Transcript Batch-25B');
  insertScore.run('sc_mee_405', 'std_meera', 'CS405', 8.9, 'A+', 'Semester 7', '2026-27', now, 'University ERP Official Transcript Batch-26A');
  insertScore.run('sc_mee_499', 'std_meera', 'CS499', 9.4, 'O', 'Semester 8', '2026-27', now, 'University ERP Official Transcript Batch-26B');

  // Scores for Student 7: Priya Patel (Foundation & Developing)
  insertScore.run('sc_pri_101', 'std_priya', 'CS101', 7.8, 'A', 'Semester 1', '2023-24', now, 'University ERP Official Transcript Batch-23A');
  insertScore.run('sc_pri_201', 'std_priya', 'CS201', 7.4, 'B+', 'Semester 2', '2023-24', now, 'University ERP Official Transcript Batch-23A');
  insertScore.run('sc_pri_202', 'std_priya', 'CS202', 8.0, 'A', 'Semester 3', '2024-25', now, 'University ERP Official Transcript Batch-24A');
  insertScore.run('sc_pri_301', 'std_priya', 'CS301', 8.2, 'A', 'Semester 4', '2024-25', now, 'University ERP Official Transcript Batch-24B');

  // Scores for Student 8: Siddharth Roy (Developing Core)
  insertScore.run('sc_sid_101', 'std_siddharth', 'CS101', 8.0, 'A', 'Semester 1', '2023-24', now, 'University ERP Official Transcript Batch-23A');
  insertScore.run('sc_sid_201', 'std_siddharth', 'CS201', 7.9, 'A', 'Semester 2', '2023-24', now, 'University ERP Official Transcript Batch-23A');
  insertScore.run('sc_sid_202', 'std_siddharth', 'CS202', 8.2, 'A', 'Semester 3', '2024-25', now, 'University ERP Official Transcript Batch-24A');
  insertScore.run('sc_sid_304', 'std_siddharth', 'CS304', 8.5, 'A+', 'Semester 5', '2025-26', now, 'University ERP Official Transcript Batch-25A');

  // Scores for Student 9: Vikram Mehta (Developing Systems)
  insertScore.run('sc_vik_101', 'std_vikram', 'CS101', 7.5, 'B+', 'Semester 1', '2023-24', now, 'University ERP Official Transcript Batch-23A');
  insertScore.run('sc_vik_201', 'std_vikram', 'CS201', 7.6, 'B+', 'Semester 2', '2023-24', now, 'University ERP Official Transcript Batch-23A');
  insertScore.run('sc_vik_303', 'std_vikram', 'CS303', 8.1, 'A', 'Semester 5', '2025-26', now, 'University ERP Official Transcript Batch-25A');

  // Scores for Student 10: Aditya Joshi (Developing Project)
  insertScore.run('sc_adi_101', 'std_aditya', 'CS101', 8.1, 'A', 'Semester 1', '2023-24', now, 'University ERP Official Transcript Batch-23A');
  insertScore.run('sc_adi_201', 'std_aditya', 'CS201', 8.3, 'A', 'Semester 2', '2023-24', now, 'University ERP Official Transcript Batch-23A');
  insertScore.run('sc_adi_304', 'std_aditya', 'CS304', 8.8, 'A+', 'Semester 5', '2025-26', now, 'University ERP Official Transcript Batch-25A');

  // -------------------------------------------------------------
  // HELPER FUNCTIONS FOR SEEDING VERIFIED EVIDENCE WORKFLOWS
  // -------------------------------------------------------------
  const insertSubmission = db.prepare(`
    INSERT INTO evidence_submissions (
      id, student_id, title, category, description, evidence_url, document_name, reflection_summary, status, created_at, updated_at, submitted_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertEvidenceMap = db.prepare(`
    INSERT INTO evidence_competency_mappings (id, evidence_id, competency_id)
    VALUES (?, ?, ?)
  `);
  const insertReview = db.prepare(`
    INSERT INTO mentor_reviews (id, evidence_id, mentor_id, decision, feedback, competency_validation_notes, reviewed_at)
    VALUES (?, ?, 'mnt_ramesh', ?, ?, ?, ?)
  `);
  const insertSession = db.prepare(`
    INSERT INTO ai_interview_sessions (id, evidence_id, student_id, status, current_question_index, total_questions, ai_model, started_at, completed_at)
    VALUES (?, ?, ?, ?, ?, ?, 'gemini-3.8-flash', ?, ?)
  `);
  const insertQuestion = db.prepare(`
    INSERT INTO ai_interview_questions (id, session_id, question_index, competency_id, question_text, rubric_focus)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const insertAnswer = db.prepare(`
    INSERT INTO ai_interview_answers (id, question_id, session_id, answer_text, submitted_at)
    VALUES (?, ?, ?, ?, ?)
  `);
  const insertEval = db.prepare(`
    INSERT INTO competency_evaluations (id, session_id, evidence_id, student_id, competency_id, score, rubric_conceptual, rubric_application, rubric_reasoning, rubric_problem_solving, rubric_evidence_depth, rationale, evaluated_at, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'valid')
  `);

  const addEvaluation = (
    id: string,
    sessionId: string,
    evidenceId: string,
    studentId: string,
    competencyId: string,
    score: number,
    rationale: string,
    c?: number,
    a?: number,
    r?: number,
    p?: number,
    e?: number
  ) => {
    insertEval.run(
      id,
      sessionId,
      evidenceId,
      studentId,
      competencyId,
      score,
      c ?? score,
      a ?? score,
      r ?? score,
      p ?? score,
      e ?? score,
      rationale,
      now
    );
  };

  // =============================================================
  // ARJUN SHARMA (std_arjun): Badges B01 (CodeForge) & B03 (WebWeaver)
  // =============================================================
  // Arjun Ev 1: AsyncQueue (C01, C02, C04, C05)
  insertSubmission.run('ev_arj_01', 'std_arjun', 'AsyncQueue: Distributed In-Memory Message Broker', 'Project', 'Engineered a distributed priority queue with Raft consensus, atomic writes, and worker pools in Go.', 'https://github.com/cse-student-twin/asyncqueue', 'architecture_spec.pdf', 'Deepened grasp of lock-free concurrency, memory safety, and network backpressure.', 'Published', now, now, now);
  insertEvidenceMap.run('ecm_arj1_1', 'ev_arj_01', 'C01');
  insertEvidenceMap.run('ecm_arj1_2', 'ev_arj_01', 'C02');
  insertEvidenceMap.run('ecm_arj1_3', 'ev_arj_01', 'C04');
  insertEvidenceMap.run('ecm_arj1_4', 'ev_arj_01', 'C05');
  insertReview.run('rev_arj_01', 'ev_arj_01', 'Approved', 'Outstanding engineering rigor. Verified repository git commit history and unit test coverage exceeding 92%.', 'Validated competencies C01, C02, C04, and C05.', now);
  insertSession.run('ses_arj_01', 'ev_arj_01', 'std_arjun', 'completed', 4, 4, now, now);

  const arjQas1 = [
    { qid: 'q_arj1_1', c: 'C01', q: 'In your message broker, how did you prevent race conditions during concurrent pop operations without deadlocking worker threads?', a: 'I implemented a mutex-protected priority queue with Go sync.Mutex and condition variables (sync.Cond) for worker notification.', f: 'Concurrency & Language Semantics' },
    { qid: 'q_arj1_2', c: 'C02', q: 'What data structure did you choose for the priority queue and what are its asymptotic time complexities for enqueue and dequeue?', a: 'A binary min-heap was implemented over a slice. Enqueue takes O(log n) time to bubble up, and dequeue extracts root in O(log n) time.', f: 'Asymptotic Analysis & Data Structures' },
    { qid: 'q_arj1_3', c: 'C04', q: 'How does your software architecture separate broker networking from storage backends?', a: 'Applied hexagonal architecture: storage backends implement a StorageEngine interface, decoupling transport handlers from data persistence.', f: 'Architectural Patterns & Decoupling' },
    { qid: 'q_arj1_4', c: 'C05', q: 'Describe your version control workflow, branching strategy, and how CI verified commits.', a: 'Followed GitHub flow with protected main branch, automated GitHub Actions running golangci-lint, race detector flag tests, and required PR peer approvals.', f: 'SDLC, Code Quality & CI/CD' }
  ];
  arjQas1.forEach((q, idx) => {
    insertQuestion.run(q.qid, 'ses_arj_01', idx, q.c, q.q, q.f);
    insertAnswer.run(`ans_${q.qid}`, q.qid, 'ses_arj_01', q.a, now);
  });
  addEvaluation('eval_arj1_C01', 'ses_arj_01', 'ev_arj_01', 'std_arjun', 'C01', 8.8, 'Demonstrated precise knowledge of Go concurrency and sync primitives.');
  addEvaluation('eval_arj1_C02', 'ses_arj_01', 'ev_arj_01', 'std_arjun', 'C02', 8.6, 'Accurately articulated heap invariants and memory bounds.');
  addEvaluation('eval_arj1_C04', 'ses_arj_01', 'ev_arj_01', 'std_arjun', 'C04', 8.4, 'Clear interface abstraction separating storage engine from transport adapters.');
  addEvaluation('eval_arj1_C05', 'ses_arj_01', 'ev_arj_01', 'std_arjun', 'C05', 8.9, 'Exemplary CI workflow with race detection and pull request rigor.');

  // Arjun Ev 2: Chaos Testing (C03, C06)
  insertSubmission.run('ev_arj_02', 'std_arjun', 'Microservice Chaos Test Suite (SRE Internship)', 'Internship', 'Automated failure injection and mutation testing framework during 12-week software engineering internship at CloudScale Inc.', 'https://github.com/cse-student-twin/chaos-test-suite', 'internship_completion_certificate.pdf', 'Learned the critical difference between line coverage and fault-detection efficacy under network partition scenarios.', 'Published', now, now, now);
  insertEvidenceMap.run('ecm_arj2_1', 'ev_arj_02', 'C03');
  insertEvidenceMap.run('ecm_arj2_2', 'ev_arj_02', 'C06');
  insertReview.run('rev_arj_02', 'ev_arj_02', 'Approved', 'Verified internship mentor recommendation and certificate. Tests demonstrate high maturity.', 'Validates C03 and C06.', now);
  insertSession.run('ses_arj_02', 'ev_arj_02', 'std_arjun', 'completed', 2, 2, now, now);

  insertQuestion.run('q_arj2_1', 'ses_arj_02', 0, 'C03', 'How did you logically formulate edge cases for network partition recovery without generating false-positive test alarms?', 'Logical Problem Solving');
  insertAnswer.run('ans_q_arj2_1', 'q_arj2_1', 'ses_arj_02', 'Used state machine invariant checkers asserting that regardless of message drop order, nodes reached a consistent terminal state within bounded clock cycles.', now);
  insertQuestion.run('q_arj2_2', 'ses_arj_02', 1, 'C06', 'Explain your mutation testing strategy and how it improved test suite quality beyond line coverage.', 'Mutation Testing');
  insertAnswer.run('ans_q_arj2_2', 'q_arj2_2', 'ses_arj_02', 'Ran mutation engines flipping boundary operators. If the test suite did not fail, the mutant survived, exposing blind spots.', now);
  addEvaluation('eval_arj2_C03', 'ses_arj_02', 'ev_arj_02', 'std_arjun', 'C03', 8.5, 'Analytical reasoning about distributed system invariants.');
  addEvaluation('eval_arj2_C06', 'ses_arj_02', 'ev_arj_02', 'std_arjun', 'C06', 9.1, 'Deep understanding of mutation score vs line coverage.');

  // Arjun Ev 3: Micro-Frontend & GraphQL Gateway (C07, C10, C16)
  insertSubmission.run('ev_arj_03', 'std_arjun', 'OmniCommerce: Micro-Frontend & GraphQL Gateway Platform', 'Project', 'Engineered federated GraphQL gateway and high-performance React client with Apollo client-side caching, relational PostgreSQL indexing, and WCAG accessibility standards.', 'https://github.com/cse-student-twin/omnicommerce-platform', 'system_performance_benchmark.pdf', 'Designed schema stitching and client cache invalidation strategies that reduced p99 latency by 45%.', 'Published', now, now, now);
  insertEvidenceMap.run('ecm_arj3_1', 'ev_arj_03', 'C07');
  insertEvidenceMap.run('ecm_arj3_2', 'ev_arj_03', 'C10');
  insertEvidenceMap.run('ecm_arj3_3', 'ev_arj_03', 'C16');
  insertReview.run('rev_arj_03', 'ev_arj_03', 'Approved', 'Repository reflects professional GraphQL schema federation and rigorous usability audit.', 'Validates C07, C10, C16.', now);
  insertSession.run('ses_arj_03', 'ev_arj_03', 'std_arjun', 'completed', 3, 3, now, now);

  insertQuestion.run('q_arj3_1', 'ses_arj_03', 0, 'C07', 'How did you solve the N+1 query problem when resolving nested entity relationships in GraphQL with PostgreSQL?', 'Database Optimization');
  insertAnswer.run('ans_q_arj3_1', 'q_arj3_1', 'ses_arj_03', 'Implemented DataLoader pattern for batching and per-request memoization, collapsing individual foreign key lookups into single SQL WHERE IN queries.', now);
  insertQuestion.run('q_arj3_2', 'ses_arj_03', 1, 'C10', 'Explain your caching and invalidation strategy across federated subgraphs.', 'API Architecture');
  insertAnswer.run('ans_q_arj3_2', 'q_arj3_2', 'ses_arj_03', 'Utilized Apollo Gateway entity cache tags with surrogate-key HTTP headers, invalidating only modified subgraphs without purging edge CDN caches.', now);
  insertQuestion.run('q_arj3_3', 'ses_arj_03', 2, 'C16', 'How did you ensure keyboard accessibility across dynamic composite widgets like autocomplete dropdowns?', 'UI Usability & WCAG');
  insertAnswer.run('ans_q_arj3_3', 'q_arj3_3', 'ses_arj_03', 'Implemented ARIA combobox pattern with aria-activedescendant, roving tabindex, and Escape key focus return to the search input.', now);

  addEvaluation('eval_arj3_C07', 'ses_arj_03', 'ev_arj_03', 'std_arjun', 'C07', 8.7, 'Excellent knowledge of DataLoader batching and query planning.');
  addEvaluation('eval_arj3_C10', 'ses_arj_03', 'ev_arj_03', 'std_arjun', 'C10', 8.9, 'Mastery of GraphQL federated subgraphs and edge caching.');
  addEvaluation('eval_arj3_C16', 'ses_arj_03', 'ev_arj_03', 'std_arjun', 'C16', 8.6, 'Flawless execution of ARIA combobox and focus trap management.');

  // =============================================================
  // ANANYA IYER (std_ananya): Badges B02 (DataNova) & B08 (IntelliBuild)
  // =============================================================
  // Ananya Ev 1: NeuroScan U-Net (C02, C12, C13)
  insertSubmission.run('ev_ana_01', 'std_ananya', 'NeuroScan: Brain MRI Tumor Segmentation with Attention U-Net', 'Contest / Hackathon', 'Placed 2nd in National AI in Health Hackathon 2025. Implemented spatial attention gates in PyTorch achieving 0.89 Dice score on BraTS dataset.', 'https://github.com/cse-student-twin/neuroscan-attention-unet', 'hackathon_award_certificate.pdf', 'Learned data augmentation techniques for extreme class imbalance and memory optimization during 3D convolution backward passes.', 'Published', now, now, now);
  insertEvidenceMap.run('ecm_ana1_1', 'ev_ana_01', 'C02');
  insertEvidenceMap.run('ecm_ana1_2', 'ev_ana_01', 'C12');
  insertEvidenceMap.run('ecm_ana1_3', 'ev_ana_01', 'C13');
  insertReview.run('rev_ana_01', 'ev_ana_01', 'Approved', 'Verified hackathon certification and model ablation study. Strong grasp of attention mechanics.', 'Validated C02, C12, C13.', now);
  insertSession.run('ses_ana_01', 'ev_ana_01', 'std_ananya', 'completed', 3, 3, now, now);

  insertQuestion.run('q_ana1_1', 'ses_ana_01', 0, 'C02', 'How does the attention gate mechanism affect asymptotic computational complexity compared to standard skip connections?', 'Complexity');
  insertAnswer.run('ans_q_ana1_1', 'q_ana1_1', 'ses_ana_01', 'Standard skip connections concatenate feature maps in O(C*H*W) time. Attention gates introduce 1x1 convolutions and sigmoid gating, which adds small linear constant overhead O(C*H*W) while avoiding costly quadratic self-attention.', now);
  insertQuestion.run('q_ana1_2', 'ses_ana_01', 1, 'C12', 'Explain why Dice loss was chosen over Cross-Entropy for brain MRI segmentation.', 'Deep Learning');
  insertAnswer.run('ans_q_ana1_2', 'q_ana1_2', 'ses_ana_01', 'Cross-entropy is dominated by background voxels (98% of MRI volume). Dice loss directly maximizes intersection-over-union, preventing the network from trivial local minima predicting pure background.', now);
  insertQuestion.run('q_ana1_3', 'ses_ana_01', 2, 'C13', 'What statistical hypothesis test did you conduct to verify that your attention variant was significantly better than baseline U-Net?', 'Statistical Inference');
  insertAnswer.run('ans_q_ana1_3', 'q_ana1_3', 'ses_ana_01', 'We performed a Wilcoxon signed-rank test across 5-fold cross-validation folds. With p = 0.008 < 0.01, the Dice score improvement was statistically significant beyond stochastic weight initialization.', now);

  addEvaluation('eval_ana1_C02', 'ses_ana_01', 'ev_ana_01', 'std_ananya', 'C02', 8.8, 'Precise understanding of tensor complexity and linear scaling of 1x1 gated attention.');
  addEvaluation('eval_ana1_C12', 'ses_ana_01', 'ev_ana_01', 'std_ananya', 'C12', 9.3, 'Outstanding articulation of class imbalance dynamics and loss gradient behavior.');
  addEvaluation('eval_ana1_C13', 'ses_ana_01', 'ev_ana_01', 'std_ananya', 'C13', 8.9, 'Proper non-parametric statistical hypothesis formulation with cross-validation rigor.');

  // Ananya Ev 2: Feature Store & Vector DB (C01, C07, C03)
  insertSubmission.run('ev_ana_02', 'std_ananya', 'VectraStore: Low-Latency Feature Store & HNSW Vector Index', 'Project', 'Engineered an in-memory vector index with Hierarchical Navigable Small World (HNSW) graphs, cosine similarity SIMD intrinsics, and dual PostgreSQL metadata storage.', 'https://github.com/cse-student-twin/vectrastore', 'hnsw_benchmark_report.pdf', 'Implemented graph search heuristics reducing vector recall latency from 80ms to 2.4ms for 1M 768-dim embeddings.', 'Published', now, now, now);
  insertEvidenceMap.run('ecm_ana2_1', 'ev_ana_02', 'C01');
  insertEvidenceMap.run('ecm_ana2_2', 'ev_ana_02', 'C07');
  insertEvidenceMap.run('ecm_ana2_3', 'ev_ana_02', 'C03');
  insertReview.run('rev_ana_02', 'ev_ana_02', 'Approved', 'Verified C++/Rust code and benchmark scripts against standard SIFT dataset. Exceptional performance engineering.', 'Validates C01, C07, C03.', now);
  insertSession.run('ses_ana_02', 'ev_ana_02', 'std_ananya', 'completed', 3, 3, now, now);

  insertQuestion.run('q_ana2_1', 'ses_ana_02', 0, 'C01', 'How did you utilize SIMD vectorization to accelerate dot product computations in C++?', 'Systems Programming');
  insertAnswer.run('ans_q_ana2_1', 'q_ana2_1', 'ses_ana_02', 'Used AVX-512 intrinsics (_mm512_fmadd_ps) to process 16 float32 values per instruction cycle with aligned memory allocations.', now);
  insertQuestion.run('q_ana2_2', 'ses_ana_02', 1, 'C07', 'How did you synchronize dynamic vector index updates with relational database transactions?', 'Database Architecture');
  insertAnswer.run('ans_q_ana2_2', 'q_ana2_2', 'ses_ana_02', 'Implemented write-ahead logging (WAL) mirroring PostgreSQL logical replication slots via pgoutput plugin.', now);
  insertQuestion.run('q_ana2_3', 'ses_ana_02', 2, 'C03', 'Analyze the theoretical trade-off between M (max edges per node) and efSearch in HNSW graph recall.', 'Computational Problem Solving');
  insertAnswer.run('ans_q_ana2_3', 'q_ana2_3', 'ses_ana_02', 'Higher M improves graph connectivity at the cost of O(M * log N) memory and slower insertion, while efSearch tunes search precision vs latency at query time.', now);

  addEvaluation('eval_ana2_C01', 'ses_ana_02', 'ev_ana_02', 'std_ananya', 'C01', 9.0, 'Mastery of AVX SIMD vectorization and cache alignment.');
  addEvaluation('eval_ana2_C07', 'ses_ana_02', 'ev_ana_02', 'std_ananya', 'C07', 8.8, 'Solid architectural design using PostgreSQL logical decoding replication.');
  addEvaluation('eval_ana2_C03', 'ses_ana_02', 'ev_ana_02', 'std_ananya', 'C03', 8.9, 'Precise mathematical analysis of nearest-neighbor graph heuristics.');

  // Ananya Ev 3: Multimodal Clinical Diagnostic UI (C04, C10, C16)
  insertSubmission.run('ev_ana_03', 'std_ananya', 'ClinAI: Multimodal Medical Diagnostic Workbench', 'Project', 'Full-stack AI diagnostic web application with DICOM medical image viewer, streaming Gemini LLM radiological reports, and accessible UI controls.', 'https://github.com/cse-student-twin/clinai-workbench', 'clinical_usability_study.pdf', 'Integrated WebGL shaders for real-time window-level contrast adjustment and Server-Sent Events (SSE) streaming.', 'Published', now, now, now);
  insertEvidenceMap.run('ecm_ana3_1', 'ev_ana_03', 'C04');
  insertEvidenceMap.run('ecm_ana3_2', 'ev_ana_03', 'C10');
  insertEvidenceMap.run('ecm_ana3_3', 'ev_ana_03', 'C16');
  insertReview.run('rev_ana_03', 'ev_ana_03', 'Approved', 'Verified user study with hospital clinicians. Exemplary software architecture and accessible interface design.', 'Validates C04, C10, C16.', now);
  insertSession.run('ses_ana_03', 'ev_ana_03', 'std_ananya', 'completed', 3, 3, now, now);

  insertQuestion.run('q_ana3_1', 'ses_ana_03', 0, 'C04', 'How does your frontend architecture decouple AI model inference providers from medical visualization widgets?', 'Software Design');
  insertAnswer.run('ans_q_ana3_1', 'q_ana3_1', 'ses_ana_03', 'Implemented Strategy and Observer patterns where model drivers conform to an InferenceStreamProvider interface.', now);
  insertQuestion.run('q_ana3_2', 'ses_ana_03', 1, 'C10', 'Explain your backpressure handling during high-throughput SSE token streaming.', 'Web & API');
  insertAnswer.run('ans_q_ana3_2', 'q_ana3_2', 'ses_ana_03', 'Used TransformStreams with chunk buffering and requestAnimationFrame throttling to prevent DOM thrashing.', now);
  insertQuestion.run('q_ana3_3', 'ses_ana_03', 2, 'C16', 'How did you ensure clinical safety and usability during diagnostic tool interaction?', 'Usability & UX');
  insertAnswer.run('ans_q_ana3_3', 'q_ana3_3', 'ses_ana_03', 'Conformed to FDA guidelines on medical software interfaces with persistent scale legends and zero modal popups during inspection.', now);

  addEvaluation('eval_ana3_C04', 'ses_ana_03', 'ev_ana_03', 'std_ananya', 'C04', 8.6, 'Clean application of Strategy pattern and modularity.');
  addEvaluation('eval_ana3_C10', 'ses_ana_03', 'ev_ana_03', 'std_ananya', 'C10', 9.1, 'Outstanding streaming API integration with requestAnimationFrame rendering.');
  addEvaluation('eval_ana3_C16', 'ses_ana_03', 'ev_ana_03', 'std_ananya', 'C16', 8.8, 'Comprehensive clinical usability considerations and ergonomic workflows.');

  // =============================================================
  // ROHAN VERMA (std_rohan): Badges B04 (CloudPilot) & B07 (DeployX)
  // =============================================================
  // Rohan Ev 1: KubeDeploy Operator (C05, C11, C15)
  insertSubmission.run('ev_roh_01', 'std_rohan', 'KubeDeploy: Custom Kubernetes Operator for Progressive Delivery', 'Project', 'Engineered a Kubernetes CRD and Go operator for automated canary analysis with Prometheus metrics, automated rollback, and distributed leader election.', 'https://github.com/cse-student-twin/kubedeploy-operator', 'crd_design_spec.pdf', 'Mastered client-go informer caches, reconciliation loops, and distributed consensus semantics.', 'Published', now, now, now);
  insertEvidenceMap.run('ecm_roh1_1', 'ev_roh_01', 'C05');
  insertEvidenceMap.run('ecm_roh1_2', 'ev_roh_01', 'C11');
  insertEvidenceMap.run('ecm_roh1_3', 'ev_roh_01', 'C15');
  insertReview.run('rev_roh_01', 'ev_roh_01', 'Approved', 'Verified CRD manifests and live cluster tests. Operator handles split-brain and node churn cleanly.', 'Validates C05, C11, C15.', now);
  insertSession.run('ses_roh_01', 'ev_roh_01', 'std_rohan', 'completed', 3, 3, now, now);

  insertQuestion.run('q_roh1_1', 'ses_roh_01', 0, 'C05', 'Explain how you structured your GitOps release automation with ArgoCD and Helm.', 'DevOps & GitOps');
  insertAnswer.run('ans_q_roh1_1', 'q_roh1_1', 'ses_roh_01', 'Built declarative Helm charts with app-of-apps pattern in ArgoCD, enforcing signed commits via GPG before syncing.', now);
  insertQuestion.run('q_roh1_2', 'ses_roh_01', 1, 'C11', 'How does your operator reconcile desired state during Kubernetes API server connectivity loss?', 'Cloud & Orchestration');
  insertAnswer.run('ans_q_roh1_2', 'q_roh1_2', 'ses_roh_01', 'Uses exponential backoff requeueing and local Informer cache fallback with leader election leases in etcd.', now);
  insertQuestion.run('q_roh1_3', 'ses_roh_01', 2, 'C15', 'How did you handle split-brain and distributed lock contention between multi-replica operator instances?', 'Distributed Systems');
  insertAnswer.run('ans_q_roh1_3', 'q_roh1_3', 'ses_roh_01', 'Employed Kubernetes coordination.k8s.io Lease objects with heartbeats every 2s and lease duration of 15s to guarantee mutual exclusion.', now);

  addEvaluation('eval_roh1_C05', 'ses_roh_01', 'ev_roh_01', 'std_rohan', 'C05', 8.7, 'Professional GitOps automation and branch policies.');
  addEvaluation('eval_roh1_C11', 'ses_roh_01', 'ev_roh_01', 'std_rohan', 'C11', 9.2, 'Deep understanding of Kubernetes reconciliation loops and informer caches.');
  addEvaluation('eval_roh1_C15', 'ses_roh_01', 'ev_roh_01', 'std_rohan', 'C15', 9.0, 'Rigorous distributed lease coordination and fault isolation.');

  // Rohan Ev 2: Distributed Tracing & Observability Mesh (C06, C08, C09)
  insertSubmission.run('ev_roh_02', 'std_rohan', 'TelemetryMesh: eBPF-Based Kernel Network Observability Engine', 'Internship', 'Developed eBPF kernel probes at PlatformScale Labs to capture TCP socket latencies, dropped packets, and HTTP/2 trace contexts without user-space context switches.', 'https://github.com/cse-student-twin/telemetry-ebpf-mesh', 'internship_evaluation_report.pdf', 'Analyzed Linux kernel SKB buffers and socket filter ring buffers under 100k packets/sec load.', 'Published', now, now, now);
  insertEvidenceMap.run('ecm_roh2_1', 'ev_roh_02', 'C06');
  insertEvidenceMap.run('ecm_roh2_2', 'ev_roh_02', 'C08');
  insertEvidenceMap.run('ecm_roh2_3', 'ev_roh_02', 'C09');
  insertReview.run('rev_roh_02', 'ev_roh_02', 'Approved', 'Verified eBPF code passes kernel verifier. Exemplary systems engineering.', 'Validates C06, C08, C09.', now);
  insertSession.run('ses_roh_02', 'ev_roh_02', 'std_rohan', 'completed', 3, 3, now, now);

  insertQuestion.run('q_roh2_1', 'ses_roh_02', 0, 'C06', 'How did you verify that your kernel probes did not introduce memory leaks or performance regressions?', 'Software Quality');
  insertAnswer.run('ans_q_roh2_1', 'q_roh2_1', 'ses_roh_02', 'Benchmarked with perf, flamegraphs, and kernel memory leak detectors (kmemleak) showing CPU overhead < 0.8%.', now);
  insertQuestion.run('q_roh2_2', 'ses_roh_02', 1, 'C08', 'Explain how eBPF verifier enforces kernel safety and how you structured your BPF maps.', 'OS & Systems');
  insertAnswer.run('ans_q_roh2_2', 'q_roh2_2', 'ses_roh_02', 'The verifier checks all code paths for bounded loops and valid pointer dereferences. Used BPF_MAP_TYPE_RINGBUF for lockless data streaming to user-space.', now);
  insertQuestion.run('q_roh2_3', 'ses_roh_02', 2, 'C09', 'How did your probe track TCP state transitions during asymmetric route packet drops?', 'Networks & Protocols');
  insertAnswer.run('ans_q_roh2_3', 'q_roh2_3', 'ses_roh_02', 'Hooked into tracepoint/sock/inet_sock_set_state extracting 4-tuple IP/ports, RTT estimates, and TCP retransmission timeouts (RTO).', now);

  addEvaluation('eval_roh2_C06', 'ses_roh_02', 'ev_roh_02', 'std_rohan', 'C06', 8.7, 'Empirical benchmarking with flamegraphs and bounded kernel overhead.');
  addEvaluation('eval_roh2_C08', 'ses_roh_02', 'ev_roh_02', 'std_rohan', 'C08', 8.8, 'Outstanding comprehension of Linux kernel eBPF ring buffers and paging.');
  addEvaluation('eval_roh2_C09', 'ses_roh_02', 'ev_roh_02', 'std_rohan', 'C09', 8.9, 'Mastery of TCP state machines, socket structures, and flow telemetry.');

  // =============================================================
  // DIVYA NAIR (std_divya): Badge B05 (CyberShield)
  // =============================================================
  // Divya Ev 1: Zero-Trust Identity Provider (C05, C14, C15)
  insertSubmission.run('ev_div_01', 'std_divya', 'AegisAuth: Zero-Trust Cryptographic Identity & Policy Broker', 'Project', 'Engineered open-source zero-trust authorization service with mutual TLS, SPIFFE/SPIRE x509 SVID validation, and distributed Open Policy Agent (OPA) policy evaluation.', 'https://github.com/cse-student-twin/aegisauth-zerotrust', 'cryptographic_audit_whitepaper.pdf', 'Designed continuous token revocation and cryptographic replay attack defenses under high load.', 'Published', now, now, now);
  insertEvidenceMap.run('ecm_div1_1', 'ev_div_01', 'C05');
  insertEvidenceMap.run('ecm_div1_2', 'ev_div_01', 'C14');
  insertEvidenceMap.run('ecm_div1_3', 'ev_div_01', 'C15');
  insertReview.run('rev_div_01', 'ev_div_01', 'Approved', 'Verified cryptographic proofs and security audit. Exceptional application of zero-trust architecture.', 'Validates C05, C14, C15.', now);
  insertSession.run('ses_div_01', 'ev_div_01', 'std_divya', 'completed', 3, 3, now, now);

  insertQuestion.run('q_div1_1', 'ses_div_01', 0, 'C05', 'How did you integrate automated security dependency scanning and SAST in CI?', 'DevSecOps');
  insertAnswer.run('ans_q_div1_1', 'q_div1_1', 'ses_div_01', 'Configured Trivy, Semgrep, and Cosign binary image signing in GitHub Actions with build failure gates on any critical CVE.', now);
  insertQuestion.run('q_div1_2', 'ses_div_01', 1, 'C14', 'Explain how SPIFFE/SPIRE SVIDs protect against stolen credential replay across microservice boundaries.', 'Cybersecurity');
  insertAnswer.run('ans_q_div1_2', 'q_div1_2', 'ses_div_01', 'X.509 SVIDs have short 1-hour lifetimes and are bound to node attestations via TPM chips, rendering intercepted certs unusable on foreign hosts.', now);
  insertQuestion.run('q_div1_3', 'ses_div_01', 2, 'C15', 'How do you maintain distributed policy consistency across globally dispersed edge POPs?', 'Distributed Security');
  insertAnswer.run('ans_q_div1_3', 'q_div1_3', 'ses_div_01', 'OPA policies are bundled and signed, then broadcasted via gRPC streaming with local in-memory caching for zero-network-latency evaluation.', now);

  addEvaluation('eval_div1_C05', 'ses_div_01', 'ev_div_01', 'std_divya', 'C05', 8.7, 'Rigorous DevSecOps with automated container signing and SAST.');
  addEvaluation('eval_div1_C14', 'ses_div_01', 'ev_div_01', 'std_divya', 'C14', 9.3, 'Expert understanding of PKI, mTLS, TPM hardware attestation, and replay mitigations.');
  addEvaluation('eval_div1_C15', 'ses_div_01', 'ev_div_01', 'std_divya', 'C15', 8.8, 'Clean distributed bundle dissemination with local policy caching.');

  // Divya Ev 2: Certified Network Security (C08, C09)
  insertSubmission.run('ev_div_02', 'std_divya', 'Offensive Security & Network Defense Practical Assessment', 'Global Certification', 'Completed 24-hour practical penetration testing examination verifying buffer overflow exploits, socket hijacking, and firewall evasion.', 'https://github.com/cse-student-twin/network-hardening-lab', 'offsec_certification_badge.pdf', 'Documented root-cause vulnerability analyses and patched vulnerable Linux kernel network drivers.', 'Published', now, now, now);
  insertEvidenceMap.run('ecm_div2_1', 'ev_div_02', 'C08');
  insertEvidenceMap.run('ecm_div2_2', 'ev_div_02', 'C09');
  insertReview.run('rev_div_02', 'ev_div_02', 'Approved', 'Verified official certification authority credentials and practical penetration report.', 'Validates C08, C09.', now);
  insertSession.run('ses_div_02', 'ev_div_02', 'std_divya', 'completed', 2, 2, now, now);

  insertQuestion.run('q_div2_1', 'ses_div_02', 0, 'C08', 'Explain the mechanics of a stack buffer overflow and how ASLR and stack canaries prevent execution.', 'OS & Low-Level Security');
  insertAnswer.run('ans_q_div2_1', 'q_div2_1', 'ses_div_02', 'Overwriting the return address allows arbitrary execution. Stack canaries place a random value before the frame pointer that crashes the program if corrupted; ASLR randomizes memory addresses.', now);
  insertQuestion.run('q_div2_2', 'ses_div_02', 1, 'C09', 'How does a SYN flood attack deplete server socket resources and how do SYN cookies mitigate this?', 'Network Security');
  insertAnswer.run('ans_q_div2_2', 'q_div2_2', 'ses_div_02', 'SYN floods exhaust the half-open backlog queue. SYN cookies encode connection state into the initial TCP sequence number (ISN), allocating zero server memory until ACK arrives.', now);

  addEvaluation('eval_div2_C08', 'ses_div_02', 'ev_div_02', 'std_divya', 'C08', 8.6, 'Flawless explanation of stack frames, canaries, and memory protection.');
  addEvaluation('eval_div2_C09', 'ses_div_02', 'ev_div_02', 'std_divya', 'C09', 9.1, 'Precise mathematical analysis of TCP SYN cookie encoding and socket exhaustion.');

  // =============================================================
  // SNEHA KULKARNI (std_sneha): Badge B09 (PixelCraft)
  // =============================================================
  // Sneha Ev 1: AccessibleDesign Component Library (C10, C16, C18)
  insertSubmission.run('ev_sne_01', 'std_sneha', 'AccessibleDesign: WCAG 2.1 AA Compliant Enterprise Component Library', 'Project', 'Architected 30+ accessible React components with ARIA 1.2 roles, automated axe-core accessibility unit testing, and design system documentation.', 'https://github.com/cse-student-twin/accessible-react-ui', 'axe_audit_report.pdf', 'Learned the critical nuance between keyboard focus indicators, screen reader accessibility trees, and semantic HTML.', 'Published', now, now, now);
  insertEvidenceMap.run('ecm_sne1_1', 'ev_sne_01', 'C10');
  insertEvidenceMap.run('ecm_sne1_2', 'ev_sne_01', 'C16');
  insertEvidenceMap.run('ecm_sne1_3', 'ev_sne_01', 'C18');
  insertReview.run('rev_sne_01', 'ev_sne_01', 'Approved', 'Verified axe-core test suite and ARIA compliance. Design documentation is comprehensive.', 'Validates C10, C16, C18.', now);
  insertSession.run('ses_sne_01', 'ev_sne_01', 'std_sneha', 'completed', 3, 3, now, now);

  insertQuestion.run('q_sne1_1', 'ses_sne_01', 0, 'C10', 'How did you architect the component library for tree-shaking and zero-runtime CSS?', 'Web Development');
  insertAnswer.run('ans_q_sne1_1', 'q_sne1_1', 'ses_sne_01', 'Used Vite library mode with Rollup preserveModules and Tailwind CSS compile-time utility extraction, delivering sub-15KB bundle footprint.', now);
  insertQuestion.run('q_sne1_2', 'ses_sne_01', 1, 'C16', 'How did you handle live announcements for screen readers when notifications appear asynchronously?', 'Usability & Accessibility');
  insertAnswer.run('ans_q_sne1_2', 'q_sne1_2', 'ses_sne_01', 'Created an aria-live="polite" toast manager with role="status" and automatic queue debouncing.', now);
  insertQuestion.run('q_sne1_3', 'ses_sne_01', 2, 'C18', 'Explain how you structured component API documentation and interactive Storybook stories.', 'Technical Documentation');
  insertAnswer.run('ans_q_sne1_3', 'q_sne1_3', 'ses_sne_01', 'Documented TypeScript props with TSDoc, generating automated prop tables, accessibility audit checklists, and code snippet playgrounds.', now);

  addEvaluation('eval_sne1_C10', 'ses_sne_01', 'ev_sne_01', 'std_sneha', 'C10', 8.9, 'Modern library packaging with tree-shaking and optimized build manifests.');
  addEvaluation('eval_sne1_C16', 'ses_sne_01', 'ev_sne_01', 'std_sneha', 'C16', 9.4, 'Industry-grade accessibility implementation exceeding WCAG 2.1 AA standards.');
  addEvaluation('eval_sne1_C18', 'ses_sne_01', 'ev_sne_01', 'std_sneha', 'C18', 8.8, 'Clear, structured documentation with TSDoc and accessibility checklists.');

  // Sneha Ev 2: FinTech Inclusion App (C20)
  insertSubmission.run('ev_sne_02', 'std_sneha', 'KisanPay: Multilingual Micro-Finance Mobile Web App', 'Contest / Hackathon', 'First Place Winner at Rural Tech Hackathon 2025. Built lightweight voice-navigated financial dashboard in 4 regional languages.', 'https://github.com/cse-student-twin/kisanpay-web', 'hackathon_trophy_certificate.pdf', 'Iteratively tested usability with 40 rural cooperative society members, reducing transaction error rates by 68%.', 'Published', now, now, now);
  insertEvidenceMap.run('ecm_sne2_1', 'ev_sne_02', 'C20');
  insertReview.run('rev_sne_02', 'ev_sne_02', 'Approved', 'Verified hackathon award and field testing methodology.', 'Validates C20.', now);
  insertSession.run('ses_sne_02', 'ev_sne_02', 'std_sneha', 'completed', 1, 1, now, now);

  insertQuestion.run('q_sne2_1', 'ses_sne_02', 0, 'C20', 'How did your team iteratively pivot the interaction model based on user testing feedback?', 'Project Execution & Continuous Improvement');
  insertAnswer.run('ans_q_sne2_1', 'q_sne2_1', 'ses_sne_02', 'Field testing showed low text literacy made forms cumbersome. We pivoted to voice prompts and iconic high-contrast cards, tracking completion milestones daily.', now);
  addEvaluation('eval_sne2_C20', 'ses_sne_02', 'ev_sne_02', 'std_sneha', 'C20', 8.7, 'Remarkable iterative execution and human-centered problem solving.');

  // =============================================================
  // MEERA KRISHNAN (std_meera): Badge B10 (ImpactCatalyst)
  // =============================================================
  // Meera Ev 1: Decentralized Renewable Energy Grid Simulation (C03, C17, C20)
  insertSubmission.run('ev_mee_01', 'std_meera', 'SolarGrid: Decentralized P2P Microgrid Energy Balancing System', 'Project', 'Engineered agent-based simulation and smart contract microgrid settlement for rooftop solar peer-to-peer energy exchange.', 'https://github.com/cse-student-twin/solargrid-simulation', 'ieee_conference_preprint.pdf', 'Presented research paper at IEEE Student Conference on Emerging Energy Technologies.', 'Published', now, now, now);
  insertEvidenceMap.run('ecm_mee1_1', 'ev_mee_01', 'C03');
  insertEvidenceMap.run('ecm_mee1_2', 'ev_mee_01', 'C17');
  insertEvidenceMap.run('ecm_mee1_3', 'ev_mee_01', 'C20');
  insertReview.run('rev_mee_01', 'ev_mee_01', 'Approved', 'Verified IEEE conference paper acceptance and simulation codebase. Exceptional research execution.', 'Validates C03, C17, C20.', now);
  insertSession.run('ses_mee_01', 'ev_mee_01', 'std_meera', 'completed', 3, 3, now, now);

  insertQuestion.run('q_mee1_1', 'ses_mee_01', 0, 'C03', 'How did you formulate the multi-agent energy dispatch problem to guarantee grid equilibrium?', 'Mathematical Modeling');
  insertAnswer.run('ans_q_mee1_1', 'q_mee1_1', 'ses_mee_01', 'Formulated as an alternating direction method of multipliers (ADMM) optimization problem, proving decentralized convergence without central coordinator.', now);
  insertQuestion.run('q_mee1_2', 'ses_mee_01', 1, 'C17', 'How did you leverage smart contracts for micro-settlement without excessive gas fees?', 'Emerging Technologies');
  insertAnswer.run('ans_q_mee1_2', 'q_mee1_2', 'ses_mee_01', 'Implemented state channels where peers exchange signed cryptographic payment commitments off-chain, settling net balance once every 24 hours on-chain.', now);
  insertQuestion.run('q_mee1_3', 'ses_mee_01', 2, 'C20', 'How did you manage milestones across a 6-month research timeline leading to conference publication?', 'Project Execution');
  insertAnswer.run('ans_q_mee1_3', 'q_mee1_3', 'ses_mee_01', 'Maintained bi-weekly deliverables, conducted Monte Carlo sensitivity analyses, and incorporated peer-review revisions systematically.', now);

  addEvaluation('eval_mee1_C03', 'ses_mee_01', 'ev_mee_01', 'std_meera', 'C03', 9.1, 'Rigorous mathematical formulation using ADMM optimization.');
  addEvaluation('eval_mee1_C17', 'ses_mee_01', 'ev_mee_01', 'std_meera', 'C17', 9.2, 'Deep understanding of decentralized state channels and emerging architectures.');
  addEvaluation('eval_mee1_C20', 'ses_mee_01', 'ev_mee_01', 'std_meera', 'C20', 9.0, 'Disciplined project lifecycle management and academic publication delivery.');

  // Meera Ev 2: Open Source Core Contributor (C18, C19)
  insertSubmission.run('ev_mee_02', 'std_meera', 'Open-Source Infrastructure Tooling Core Maintainer', 'Internship', 'Maintained developer documentation and collaborated with 50+ international contributors on Apache foundation project.', 'https://github.com/cse-student-twin/open-infra-docs', 'maintainer_recognition_letter.pdf', 'Authored 15 RFCs and mentored 8 first-time open-source contributors during Google Summer of Code.', 'Published', now, now, now);
  insertEvidenceMap.run('ecm_mee2_1', 'ev_mee_02', 'C18');
  insertEvidenceMap.run('ecm_mee2_2', 'ev_mee_02', 'C19');
  insertReview.run('rev_mee_02', 'ev_mee_02', 'Approved', 'Verified Apache project commit log and project PMC recommendation letter.', 'Validates C18, C19.', now);
  insertSession.run('ses_mee_02', 'ev_mee_02', 'std_meera', 'completed', 2, 2, now, now);

  insertQuestion.run('q_mee2_1', 'ses_mee_02', 0, 'C18', 'How do you structure technical Request for Comments (RFCs) to resolve contested architectural decisions?', 'Technical Writing');
  insertAnswer.run('ans_q_mee2_1', 'q_mee2_1', 'ses_mee_02', 'Frame problem motivation first, followed by explicit design alternatives, backward compatibility impacts, and security considerations.', now);
  insertQuestion.run('q_mee2_2', 'ses_mee_02', 1, 'C19', 'How did you facilitate consensus among globally distributed developers across opposing technical approaches?', 'Collaboration & Conduct');
  insertAnswer.run('ans_q_mee2_2', 'q_mee2_2', 'ses_mee_02', 'Focused on empirical data benchmarks rather than subjective preferences, established welcoming PR review norms, and documented agreed decisions in ADRs.', now);

  addEvaluation('eval_mee2_C18', 'ses_mee_02', 'ev_mee_02', 'std_meera', 'C18', 9.2, 'Exemplary technical documentation and consensus-building RFC writing.');
  addEvaluation('eval_mee2_C19', 'ses_mee_02', 'ev_mee_02', 'std_meera', 'C19', 9.5, 'Exceptional team leadership, global collaboration, and mentoring conduct.');

  // =============================================================
  // REMAINING 4 STUDENTS (Developing / Pending Stages)
  // =============================================================
  // Priya Patel (Under Mentor Review)
  insertSubmission.run('ev_pri_01', 'std_priya', 'SmartCampus: IoT Environmental Sensor Hub', 'Project', 'Built an ESP32 micro-controller sensor network gathering campus air quality and temperature with MQTT publishing to an Express dashboard.', 'https://github.com/cse-student-twin/smart-campus', 'circuit_diagram_and_readings.pdf', 'Gained first-hand experience with packet loss over Wi-Fi and handling asynchronous data streams.', 'Under Mentor Review', now, now, now);
  insertEvidenceMap.run('ecm_pri1_1', 'ev_pri_01', 'C01');
  insertEvidenceMap.run('ecm_pri1_2', 'ev_pri_01', 'C09');
  insertEvidenceMap.run('ecm_pri1_3', 'ev_pri_01', 'C10');

  // Siddharth Roy (1 submission evaluated on C01 & C04, 0 badges active)
  insertSubmission.run('ev_sid_01', 'std_siddharth', 'SqliteCLI: Lightweight Database Query Shell', 'Project', 'Created a terminal-based SQLite query client in C with history auto-complete and formatted tabular output.', 'https://github.com/cse-student-twin/sqlite-cli', 'terminal_demo.pdf', 'Learned POSIX terminal control sequences and raw mode stdin handling.', 'Published', now, now, now);
  insertEvidenceMap.run('ecm_sid1_1', 'ev_sid_01', 'C01');
  insertEvidenceMap.run('ecm_sid1_2', 'ev_sid_01', 'C04');
  insertReview.run('rev_sid_01', 'ev_sid_01', 'Approved', 'Verified clean C code and POSIX compliance.', 'Validates C01, C04.', now);
  insertSession.run('ses_sid_01', 'ev_sid_01', 'std_siddharth', 'completed', 2, 2, now, now);

  insertQuestion.run('q_sid1_1', 'ses_sid_01', 0, 'C01', 'How did you handle dynamic string reallocation in C for unbounded SQL queries?', 'Memory Management');
  insertAnswer.run('ans_q_sid1_1', 'q_sid1_1', 'ses_sid_01', 'Used exponential buffer doubling with realloc and verified return pointers against NULL to prevent leaks.', now);
  insertQuestion.run('q_sid1_2', 'ses_sid_01', 1, 'C04', 'How does your CLI decouple the input reader from query execution engines?', 'Architecture');
  insertAnswer.run('ans_q_sid1_2', 'q_sid1_2', 'ses_sid_01', 'Implemented a dispatcher function pointer table mapping input commands to backend executors.', now);
  addEvaluation('eval_sid1_C01', 'ses_sid_01', 'ev_sid_01', 'std_siddharth', 'C01', 7.6, 'Competent memory handling in C.');
  addEvaluation('eval_sid1_C04', 'ses_sid_01', 'ev_sid_01', 'std_siddharth', 'C04', 7.7, 'Solid modular command dispatch pattern.');

  // Vikram Mehta (1 submission evaluated on C09, 0 badges active)
  insertSubmission.run('ev_vik_01', 'std_vikram', 'NetSniff: Raw Socket Ethernet Packet Analyzer', 'Project', 'Packet capture tool inspecting IP headers and TCP flags using Linux raw sockets.', 'https://github.com/cse-student-twin/netsniff', 'packet_capture_samples.pcap', 'Gained practical knowledge of network frames, checksum verification, and promiscuous mode.', 'Published', now, now, now);
  insertEvidenceMap.run('ecm_vik1_1', 'ev_vik_01', 'C09');
  insertReview.run('rev_vik_01', 'ev_vik_01', 'Approved', 'Verified raw socket code and packet parsing.', 'Validates C09.', now);
  insertSession.run('ses_vik_01', 'ev_vik_01', 'std_vikram', 'completed', 1, 1, now, now);
  insertQuestion.run('q_vik1_1', 'ses_vik_01', 0, 'C09', 'How did you calculate and verify the IP header checksum in C?', 'Protocol Checksums');
  insertAnswer.run('ans_q_vik1_1', 'q_vik1_1', 'ses_vik_01', 'Accumulated 16-bit words using ones complement arithmetic, folding carry bits and taking bitwise NOT.', now);
  addEvaluation('eval_vik1_C09', 'ses_vik_01', 'ev_vik_01', 'std_vikram', 'C09', 7.8, 'Accurate calculation of RFC 1071 ones-complement checksum algorithm.');

  // Aditya Joshi (Draft status submission)
  insertSubmission.run('ev_adi_01', 'std_aditya', 'CampusConnect: Student Club Event Scheduler', 'Project', 'Building event management calendar for university student organizations.', 'https://github.com/cse-student-twin/campus-connect', 'wireframes.pdf', 'Currently structuring relational schema and recurring event recurrence rules.', 'Draft', now, now, null);
  insertEvidenceMap.run('ecm_adi1_1', 'ev_adi_01', 'C01');
  insertEvidenceMap.run('ecm_adi1_2', 'ev_adi_01', 'C05');

  // 8. Application Settings
  db.prepare(`
    INSERT INTO application_settings (key, value, description, updated_at)
    VALUES
      ('attainment_threshold', '7.5', 'Minimum final score required to achieve competency (0-10 scale)', ?),
      ('max_competencies_per_course', '4', 'Maximum allowed competencies mapped to a single course', ?),
      ('max_competencies_per_evidence', '4', 'Maximum allowed competencies mapped to a single evidence submission', ?),
      ('ai_model_name', 'gemini-3.8-flash', 'Gemini model utilized for competency interviews', ?)
  `).run(now, now, now, now);

  // 9. Initial Audit Log
  db.prepare(`
    INSERT INTO audit_logs (id, action_type, actor_id, actor_role, target_id, details, created_at)
    VALUES ('aud_init', 'SYSTEM_INITIALIZATION', 'usr_adm_dean', 'admin', 'SYSTEM', 'Platform initialized with 20 Competency Framework, 10 Badges, 10 Enrolled Students under Mentor Dr. Ramesh Nair.', ?)
  `).run(now);
}
