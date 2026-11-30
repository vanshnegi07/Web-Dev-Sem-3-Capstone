const bcrypt = require('bcryptjs');
const { getDb } = require('../config/db');
const { gradeObjectiveAndSummarize, finalizeSubjectiveEvaluation } = require('./scoring');
const { logAudit } = require('./auditLogger');

function hoursFromNow(hours) {
  return new Date(Date.now() + hours * 3600 * 1000).toISOString();
}

function seedIfEmpty({ forceReset = false } = {}) {
  const db = getDb();

  if (forceReset) {
    db.exec(`
      DELETE FROM audit_logs;
      DELETE FROM answers;
      DELETE FROM exam_attempts;
      DELETE FROM exam_assignments;
      DELETE FROM exam_questions;
      DELETE FROM exams;
      DELETE FROM questions;
      DELETE FROM password_resets;
      DELETE FROM users;
      DELETE FROM class_groups;
      DELETE FROM sqlite_sequence;
    `);
  } else {
    const existingUsers = db.prepare(`SELECT COUNT(*) AS cnt FROM users`).get().cnt;
    if (existingUsers > 0) {
      return { seeded: false };
    }
  }

  const demoPasswordHash = bcrypt.hashSync('Password@123', 10);

  db.exec('BEGIN');
  try {
    // 1. Class Groups
    const insertGroup = db.prepare(
      `INSERT INTO class_groups (code, name, department, semester) VALUES (?, ?, ?, ?)`
    );
    const cseSem4 = insertGroup.run(
      'CSE-SEM4',
      'B.Tech CSE — Semester IV',
      'Computer Science & Engineering',
      4
    ).lastInsertRowid;
    const aimlSem4 = insertGroup.run(
      'AIML-SEM4',
      'B.Tech CSE (AI & ML) — Semester IV',
      'Computer Science & Engineering',
      4
    ).lastInsertRowid;
    const bcaSem3 = insertGroup.run(
      'BCA-SEM3',
      'BCA — Semester III',
      'School of Computer Applications',
      3
    ).lastInsertRowid;

    // 2. Users (Admin, Teachers, Students)
    const insertUser = db.prepare(
      `INSERT INTO users (name, email, password_hash, role, class_group_id, roll_number, department, bio)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const adminId = insertUser.run(
      'Dr. Kavita Rao',
      'admin@evaldesk.edu',
      demoPasswordHash,
      'admin',
      null,
      null,
      'Controller of Examinations',
      'Oversees departmental exam schedules, batch mappings, and assessment integrity.'
    ).lastInsertRowid;

    const teacherId = insertUser.run(
      'Prof. Siddharth Verma',
      'teacher@evaldesk.edu',
      demoPasswordHash,
      'teacher',
      null,
      null,
      'Computer Science & Engineering',
      'Teaches Algorithms, Database Systems, and Distributed Computing.'
    ).lastInsertRowid;

    const teacher2Id = insertUser.run(
      'Dr. Meera Iyer',
      'meera.iyer@evaldesk.edu',
      demoPasswordHash,
      'teacher',
      null,
      null,
      'Systems & Networks',
      'Teaches Operating Systems and Computer Networks.'
    ).lastInsertRowid;

    const studentId = insertUser.run(
      'Vansh Negi',
      'student@evaldesk.edu',
      demoPasswordHash,
      'student',
      cseSem4,
      '2501730158',
      'Computer Science & Engineering',
      'B.Tech CSE undergraduate focusing on systems and full-stack engineering.'
    ).lastInsertRowid;

    const aaravId = insertUser.run(
      'Aarav Sharma',
      'aarav@evaldesk.edu',
      demoPasswordHash,
      'student',
      cseSem4,
      '2501730112',
      'Computer Science & Engineering',
      ''
    ).lastInsertRowid;

    const diyaId = insertUser.run(
      'Diya Nair',
      'diya@evaldesk.edu',
      demoPasswordHash,
      'student',
      cseSem4,
      '2501730129',
      'Computer Science & Engineering',
      ''
    ).lastInsertRowid;

    insertUser.run(
      'Rohan Kulkarni',
      'rohan@evaldesk.edu',
      demoPasswordHash,
      'student',
      aimlSem4,
      '2501730204',
      'Computer Science & Engineering',
      ''
    );

    // 3. Question Bank (24 realistic questions)
    const insertQuestion = db.prepare(
      `INSERT INTO questions (subject, topic, type, prompt, options_json, correct_answer, marks, difficulty, explanation, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const questionsData = [
      // DSA (1..6)
      [
        'Data Structures & Algorithms',
        'Asymptotic Complexity',
        'mcq',
        'What is the worst-case time complexity of Merge Sort on an array of n elements?',
        ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'],
        'O(n log n)',
        2,
        'easy',
        'Merge Sort always divides the array in half and performs linear-time merging across log n levels.',
        teacherId,
      ],
      [
        'Data Structures & Algorithms',
        'Graph Algorithms',
        'mcq',
        'Which data structure gives Dijkstra’s algorithm O((V + E) log V) time complexity on sparse graphs?',
        ['Adjacency Matrix + Array', 'Stack', 'Binary Min-Heap', 'Hash Table'],
        'Binary Min-Heap',
        2,
        'medium',
        'A binary min-heap extracts the closest unvisited vertex in O(log V) and relaxes edges in O(E log V).',
        teacherId,
      ],
      [
        'Data Structures & Algorithms',
        'Dynamic Programming',
        'mcq',
        'Why does the greedy value-to-weight ratio fail to guarantee optimality in the 0/1 Knapsack problem?',
        [
          'Items cannot be split into fractions',
          'Sorting takes O(n log n) time',
          'Weights must always be prime',
          'Greedy ignores item values',
        ],
        'Items cannot be split into fractions',
        2,
        'medium',
        'Without fractional splitting, taking a high-ratio item may leave unusable capacity that a combination of other items could fill better.',
        teacherId,
      ],
      [
        'Data Structures & Algorithms',
        'Trees & Heaps',
        'true_false',
        'In a binary max-heap stored in a 0-indexed array, the parent of node i (for i > 0) is located at floor((i - 1) / 2).',
        ['True', 'False'],
        'True',
        2,
        'easy',
        'Standard 0-based heap indexing places left child at 2i+1, right child at 2i+2, and parent at floor((i-1)/2).',
        teacherId,
      ],
      [
        'Data Structures & Algorithms',
        'Sorting Stability',
        'short_answer',
        'Explain in 2–3 sentences why stability matters when sorting records by multiple keys (e.g., deadline first, then priority).',
        [],
        'A stable sort preserves the relative order of elements with equal keys. When sorting sequentially by secondary key first and primary key second, stability keeps earlier secondary-key ordering intact.',
        4,
        'medium',
        'Look for mention of preserving relative order of equal keys and enabling multi-pass / composite sorting.',
        teacherId,
      ],
      [
        'Data Structures & Algorithms',
        'Shortest Paths',
        'true_false',
        'Dijkstra’s algorithm always produces correct shortest paths even when the graph contains negative-weight edges.',
        ['True', 'False'],
        'False',
        2,
        'easy',
        'Negative edges can lower the cost of an already-finalized vertex; Bellman-Ford handles negative weights.',
        teacherId,
      ],

      // Operating Systems (7..12)
      [
        'Operating Systems',
        'Deadlocks',
        'mcq',
        'Which of the following is NOT one of the four Coffman conditions required for a deadlock?',
        ['Mutual Exclusion', 'Hold and Wait', 'Preemption', 'Circular Wait'],
        'Preemption',
        2,
        'easy',
        'The four Coffman conditions are Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.',
        teacher2Id,
      ],
      [
        'Operating Systems',
        'CPU Scheduling',
        'mcq',
        'Which CPU scheduling algorithm minimizes average waiting time for a known set of processes arriving simultaneously?',
        ['First-Come First-Served', 'Shortest Job First (SJF)', 'Round Robin', 'Priority Aging'],
        'Shortest Job First (SJF)',
        2,
        'medium',
        'SJF is provably optimal for minimizing average waiting time when burst times are known.',
        teacher2Id,
      ],
      [
        'Operating Systems',
        'Memory Management',
        'true_false',
        'Thrashing occurs when a process spends more time paging data between disk and RAM than executing actual instructions.',
        ['True', 'False'],
        'True',
        2,
        'easy',
        'Insufficient frames cause continuous page faults and severe CPU utilization collapse.',
        teacher2Id,
      ],
      [
        'Operating Systems',
        'Synchronization',
        'mcq',
        'A binary semaphore initialized to 1 behaves most similarly to which synchronization primitive?',
        ['Condition Variable', 'Mutex Lock', 'Spin Barrier', 'Read-Write Pipe'],
        'Mutex Lock',
        2,
        'medium',
        'A binary semaphore initialized to 1 enforces mutual exclusion across a critical section.',
        teacher2Id,
      ],
      [
        'Operating Systems',
        'Virtual Memory',
        'short_answer',
        'How does a Translation Lookaside Buffer (TLB) speed up virtual-to-physical address translation?',
        [],
        'A TLB is a small, fast hardware associative cache storing recent virtual-to-physical page mappings. On a TLB hit, address translation finishes in one cycle without reading the page table in main memory.',
        4,
        'medium',
        'Expected points: hardware cache of recent page table entries, avoids extra memory lookup on hit.',
        teacher2Id,
      ],
      [
        'Operating Systems',
        'Processes & Threads',
        'true_false',
        'Threads within the same process share code, heap memory, and open file descriptors, while keeping separate stacks and registers.',
        ['True', 'False'],
        'True',
        2,
        'easy',
        'Each thread has its own execution context (PC, registers, stack) within a shared address space.',
        teacher2Id,
      ],

      // Computer Networks (13..18)
      [
        'Computer Networks',
        'Transport Layer',
        'mcq',
        'Which TCP mechanism prevents a fast sender from overflowing a slow receiver’s buffer?',
        ['Congestion Window', 'Sliding Window Flow Control', 'ARP Resolution', 'DNS Caching'],
        'Sliding Window Flow Control',
        2,
        'medium',
        'The receiver advertises rwnd (receive window) in TCP headers to regulate sender throughput.',
        teacher2Id,
      ],
      [
        'Computer Networks',
        'IP Addressing',
        'mcq',
        'How many usable host IPv4 addresses are available in a /26 subnet?',
        ['30', '62', '64', '126'],
        '62',
        2,
        'medium',
        'A /26 subnet leaves 6 host bits: 2^6 - 2 = 62 usable addresses (excluding network and broadcast).',
        teacher2Id,
      ],
      [
        'Computer Networks',
        'Application Protocols',
        'true_false',
        'HTTP/1.1 persistent connections allow multiple request-response pairs over a single TCP connection by default.',
        ['True', 'False'],
        'True',
        2,
        'easy',
        'HTTP/1.1 defaults to keep-alive connections unless Connection: close is sent.',
        teacher2Id,
      ],
      [
        'Computer Networks',
        'TCP Handshake & Congestion',
        'short_answer',
        'Briefly differentiate between TCP Flow Control and TCP Congestion Control.',
        [],
        'Flow control protects the receiver from being overwhelmed by the sender using the advertised receive window (rwnd). Congestion control protects the intermediate network links and routers using cwnd and algorithms like slow start and AIMD.',
        4,
        'hard',
        'Award 2 marks for flow control (receiver buffer / rwnd) and 2 marks for congestion control (network capacity / cwnd).',
        teacher2Id,
      ],
      [
        'Computer Networks',
        'Routing Protocols',
        'mcq',
        'OSPF (Open Shortest Path First) uses which underlying routing algorithm?',
        ['Bellman-Ford Distance Vector', 'Dijkstra Link-State', 'Flooding Only', 'Token Ring'],
        'Dijkstra Link-State',
        2,
        'easy',
        'OSPF routers exchange link-state advertisements and run Dijkstra’s SPF algorithm locally.',
        teacher2Id,
      ],
      [
        'Computer Networks',
        'Link Layer',
        'true_false',
        'ARP resolves a known MAC hardware address into an IPv4 address.',
        ['True', 'False'],
        'False',
        2,
        'easy',
        'ARP maps an IPv4 address to a MAC address (RARP does the reverse).',
        teacher2Id,
      ],

      // Database Management Systems (19..24)
      [
        'Database Management Systems',
        'Normalization',
        'mcq',
        'A relation in 2NF is also in 3NF if it contains no:',
        ['Composite primary keys', 'Transitive functional dependencies of non-prime attributes', 'Foreign keys', 'NULL values'],
        'Transitive functional dependencies of non-prime attributes',
        2,
        'medium',
        '3NF eliminates transitive dependencies where a non-prime attribute depends on another non-prime attribute.',
        teacherId,
      ],
      [
        'Database Management Systems',
        'Transactions & ACID',
        'mcq',
        'Which ACID property guarantees that a committed transaction’s changes survive a system crash?',
        ['Atomicity', 'Consistency', 'Isolation', 'Durability'],
        'Durability',
        2,
        'easy',
        'Durability ensures committed writes persist via WAL/stable storage across power or crash failures.',
        teacherId,
      ],
      [
        'Database Management Systems',
        'Indexing',
        'true_false',
        'B+ Trees store actual record pointers or data rows only in the leaf nodes, making range scans efficient.',
        ['True', 'False'],
        'True',
        2,
        'medium',
        'Internal nodes store routing keys only, while linked leaf nodes support fast sequential range queries.',
        teacherId,
      ],
      [
        'Database Management Systems',
        'SQL Joins',
        'mcq',
        'Which SQL clause filters groups created by GROUP BY based on an aggregate condition?',
        ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
        'HAVING',
        2,
        'easy',
        'WHERE filters individual rows before grouping; HAVING filters grouped rows after aggregation.',
        teacherId,
      ],
      [
        'Database Management Systems',
        'Concurrency Control',
        'short_answer',
        'Explain what a dirty read anomaly is and which SQL isolation level prevents it.',
        [],
        'A dirty read occurs when Transaction T1 reads uncommitted data modified by Transaction T2, which may later roll back. Setting the isolation level to READ COMMITTED (or higher) prevents dirty reads.',
        4,
        'medium',
        'Check for uncommitted read + potential rollback explanation and READ COMMITTED isolation level.',
        teacherId,
      ],
      [
        'Database Management Systems',
        'Keys & Integrity',
        'true_false',
        'Every superkey of a relational table is also a candidate key.',
        ['True', 'False'],
        'False',
        2,
        'easy',
        'A candidate key is a minimal superkey; adding extra attributes still forms a superkey but not a candidate key.',
        teacherId,
      ],
    ];

    const qIds = questionsData.map((q) =>
      insertQuestion.run(
        q[0],
        q[1],
        q[2],
        q[3],
        JSON.stringify(q[4]),
        q[5],
        q[6],
        q[7],
        q[8],
        q[9]
      ).lastInsertRowid
    );

    // 4. Exams
    const insertExam = db.prepare(
      `INSERT INTO exams (
         title, subject, description, instructions, duration_minutes,
         starts_at, ends_at, total_marks, passing_marks,
         negative_marking_enabled, negative_mark_per_wrong, status, created_by
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertEq = db.prepare(
      `INSERT INTO exam_questions (exam_id, question_id, sort_order, marks) VALUES (?, ?, ?, ?)`
    );
    const insertAssign = db.prepare(
      `INSERT INTO exam_assignments (exam_id, group_id) VALUES (?, ?)`
    );

    // Exam 1: Active live exam for Vansh (no negative marking, mix of MCQ, T/F, Short Answer)
    const exam1Id = insertExam.run(
      'Algorithms & Complexity — Unit Test 2',
      'Data Structures & Algorithms',
      'Covers asymptotic bounds, greedy vs dynamic programming, and shortest-path algorithms.',
      '1. Read every question carefully before answering.\n2. Answers auto-save when you navigate or mark a question for review.\n3. No negative marking applies in this assessment.\n4. The test will auto-submit automatically if the countdown reaches 00:00.',
      25,
      hoursFromNow(-24),
      hoursFromNow(24 * 14),
      12,
      5,
      0,
      0,
      'published',
      teacherId
    ).lastInsertRowid;

    [
      [qIds[0], 1, 2],
      [qIds[1], 2, 2],
      [qIds[2], 3, 2],
      [qIds[3], 4, 2],
      [qIds[4], 5, 4],
    ].forEach(([qid, order, marks]) => insertEq.run(exam1Id, qid, order, marks));
    insertAssign.run(exam1Id, cseSem4);
    insertAssign.run(exam1Id, aimlSem4);

    // Exam 2: Active live speed check WITH negative marking
    const exam2Id = insertExam.run(
      'Operating Systems — Concurrency & Deadlocks Check',
      'Operating Systems',
      'Timed objective quiz testing Coffman deadlock conditions, scheduling, synchronization, and virtual memory.',
      '1. Each correct objective answer awards 2 marks.\n2. Negative marking is ENABLED: 0.5 marks will be deducted for each incorrect objective response.\n3. Unanswered questions carry zero penalty.',
      15,
      hoursFromNow(-12),
      hoursFromNow(24 * 10),
      8,
      4,
      1,
      0.5,
      'published',
      teacher2Id
    ).lastInsertRowid;

    [
      [qIds[6], 1, 2],
      [qIds[7], 2, 2],
      [qIds[8], 3, 2],
      [qIds[9], 4, 2],
    ].forEach(([qid, order, marks]) => insertEq.run(exam2Id, qid, order, marks));
    insertAssign.run(exam2Id, cseSem4);

    // Exam 3: Computer Networks — Already attempted by Vansh (pending subjective eval), Aarav & Diya (evaluated)
    const exam3Id = insertExam.run(
      'Computer Networks — Transport & Routing Assessment',
      'Computer Networks',
      'Evaluates TCP flow/congestion control, IPv4 subnetting, OSPF, and link-layer resolution.',
      '1. Objective questions are auto-evaluated upon submission.\n2. Short-answer responses are reviewed by your subject faculty.\n3. Keep technical explanations concise and accurate.',
      20,
      hoursFromNow(-72),
      hoursFromNow(24 * 5),
      10,
      4,
      0,
      0,
      'published',
      teacher2Id
    ).lastInsertRowid;

    [
      [qIds[12], 1, 2],
      [qIds[13], 2, 2],
      [qIds[14], 3, 2],
      [qIds[15], 4, 4],
    ].forEach(([qid, order, marks]) => insertEq.run(exam3Id, qid, order, marks));
    insertAssign.run(exam3Id, cseSem4);

    // Exam 4: Upcoming scheduled exam
    const exam4Id = insertExam.run(
      'DBMS Normalization & Indexing — Mid-Term',
      'Database Management Systems',
      'Comprehensive evaluation covering 2NF/3NF, ACID properties, B+ Tree indexes, and isolation levels.',
      '1. Exam window opens automatically on the scheduled date.\n2. Ensure stable connectivity before starting the 40-minute timer.',
      40,
      hoursFromNow(72),
      hoursFromNow(120),
      12,
      5,
      0,
      0,
      'published',
      teacherId
    ).lastInsertRowid;

    [
      [qIds[18], 1, 2],
      [qIds[19], 2, 2],
      [qIds[20], 3, 2],
      [qIds[21], 4, 2],
      [qIds[22], 5, 4],
    ].forEach(([qid, order, marks]) => insertEq.run(exam4Id, qid, order, marks));
    insertAssign.run(exam4Id, cseSem4);
    insertAssign.run(exam4Id, aimlSem4);
    insertAssign.run(exam4Id, bcaSem3);

    // Exam 5: Draft exam in Exam Builder
    const exam5Id = insertExam.run(
      'SQL & Integrity Constraints — Practice Draft',
      'Database Management Systems',
      'Draft practice quiz for DBMS fundamentals.',
      'Draft instructions — review questions before publishing.',
      20,
      hoursFromNow(48),
      hoursFromNow(96),
      6,
      3,
      0,
      0,
      'draft',
      teacherId
    ).lastInsertRowid;

    [
      [qIds[19], 1, 2],
      [qIds[21], 2, 2],
      [qIds[23], 3, 2],
    ].forEach(([qid, order, marks]) => insertEq.run(exam5Id, qid, order, marks));
    insertAssign.run(exam5Id, bcaSem3);

    // 5. Pre-seeded attempts on Exam 3 (for Teacher Evaluation Queue + Analytics + Student History)
    const insertAttempt = db.prepare(
      `INSERT INTO exam_attempts (exam_id, student_id, started_at, submitted_at, status)
       VALUES (?, ?, ?, ?, 'in_progress')`
    );
    const insertAnswer = db.prepare(
      `INSERT INTO answers (attempt_id, question_id, response, is_marked_for_review)
       VALUES (?, ?, ?, ?)`
    );

    // Vansh's attempt: Submitted, objective graded, short answer awaiting Teacher manual grading!
    const vanshAttemptId = insertAttempt.run(
      exam3Id,
      studentId,
      hoursFromNow(-20),
      hoursFromNow(-19.7)
    ).lastInsertRowid;

    insertAnswer.run(vanshAttemptId, qIds[12], 'Sliding Window Flow Control', 0);
    insertAnswer.run(vanshAttemptId, qIds[13], '62', 0);
    insertAnswer.run(vanshAttemptId, qIds[14], 'True', 0);
    insertAnswer.run(
      vanshAttemptId,
      qIds[15],
      'Flow control regulates sender rate based on the receiver buffer using rwnd so the receiver is not flooded. Congestion control regulates sender rate based on network congestion using cwnd and slow start / AIMD.',
      0
    );
    gradeObjectiveAndSummarize(db, vanshAttemptId);

    // Aarav's attempt: Fully evaluated
    const aaravAttemptId = insertAttempt.run(
      exam3Id,
      aaravId,
      hoursFromNow(-22),
      hoursFromNow(-21.6)
    ).lastInsertRowid;

    insertAnswer.run(aaravAttemptId, qIds[12], 'Sliding Window Flow Control', 0);
    insertAnswer.run(aaravAttemptId, qIds[13], '64', 0); // wrong
    insertAnswer.run(aaravAttemptId, qIds[14], 'True', 0);
    insertAnswer.run(
      aaravAttemptId,
      qIds[15],
      'Flow control manages receiver capacity via rwnd, whereas congestion control avoids router queue overflow via cwnd.',
      0
    );
    gradeObjectiveAndSummarize(db, aaravAttemptId);
    db.prepare(
      `UPDATE answers SET is_correct = 1, marks_awarded = 3.5, evaluator_remarks = 'Clear distinction; mention slow start for full marks.' WHERE attempt_id = ? AND question_id = ?`
    ).run(aaravAttemptId, qIds[15]);
    finalizeSubjectiveEvaluation(db, aaravAttemptId);

    // Diya's attempt: Fully evaluated
    const diyaAttemptId = insertAttempt.run(
      exam3Id,
      diyaId,
      hoursFromNow(-24),
      hoursFromNow(-23.7)
    ).lastInsertRowid;

    insertAnswer.run(diyaAttemptId, qIds[12], 'Sliding Window Flow Control', 0);
    insertAnswer.run(diyaAttemptId, qIds[13], '62', 0);
    insertAnswer.run(diyaAttemptId, qIds[14], 'True', 0);
    insertAnswer.run(
      diyaAttemptId,
      qIds[15],
      'Flow control uses receiver-advertised window rwnd to protect the destination host, while congestion control uses cwnd to protect intermediate links.',
      0
    );
    gradeObjectiveAndSummarize(db, diyaAttemptId);
    db.prepare(
      `UPDATE answers SET is_correct = 1, marks_awarded = 4, evaluator_remarks = 'Concise and accurate answer.' WHERE attempt_id = ? AND question_id = ?`
    ).run(diyaAttemptId, qIds[15]);
    finalizeSubjectiveEvaluation(db, diyaAttemptId);

    // 6. Seed Audit Log entries
    logAudit(db, {
      userId: adminId,
      action: 'CLASS_GROUP_CREATED',
      entityType: 'class_group',
      entityId: cseSem4,
      details: 'CSE-SEM4 — B.Tech CSE Semester IV initialized',
    });
    logAudit(db, {
      userId: teacherId,
      action: 'EXAM_PUBLISHED',
      entityType: 'exam',
      entityId: exam1Id,
      details: 'Algorithms & Complexity — Unit Test 2 published to CSE-SEM4, AIML-SEM4',
    });
    logAudit(db, {
      userId: teacher2Id,
      action: 'EXAM_PUBLISHED',
      entityType: 'exam',
      entityId: exam3Id,
      details: 'Computer Networks — Transport & Routing Assessment published to CSE-SEM4',
    });
    logAudit(db, {
      userId: studentId,
      action: 'EXAM_SUBMITTED',
      entityType: 'exam_attempt',
      entityId: vanshAttemptId,
      details: 'Submitted Computer Networks assessment (awaiting subjective review)',
    });
    logAudit(db, {
      userId: teacher2Id,
      action: 'ATTEMPT_EVALUATED',
      entityType: 'exam_attempt',
      entityId: diyaAttemptId,
      details: 'Finalized evaluation for Diya Nair (10/10)',
    });

    db.exec('COMMIT');
    return { seeded: true };
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

module.exports = { seedIfEmpty };
