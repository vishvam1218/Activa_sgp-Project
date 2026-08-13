-- Smart Document Action Tracker - Seed Data
-- Realistic academic demo data

USE smart_document_tracker;

-- ============================================================
-- DEMO USERS
-- Password for all: Demo@1234 (hashed with bcrypt)
-- ============================================================
INSERT INTO users (id, name, email, password_hash, role) VALUES
(1, 'Arjun Sharma', 'arjun@student.edu', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMaJobMGHBJYKP.aG4LqhECmjS', 'student'),
(2, 'Priya Nair', 'priya@faculty.edu', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMaJobMGHBJYKP.aG4LqhECmjS', 'faculty'),
(3, 'Rohan Mehta', 'rohan@student.edu', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMaJobMGHBJYKP.aG4LqhECmjS', 'student'),
(4, 'Admin User', 'admin@smartdoc.edu', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMaJobMGHBJYKP.aG4LqhECmjS', 'admin')
ON DUPLICATE KEY UPDATE email=email;

-- ============================================================
-- DEMO DOCUMENTS
-- ============================================================
INSERT INTO documents (id, user_id, original_filename, stored_filename, file_type, file_size, processing_status, extracted_text, summary, page_count, version_group_id) VALUES
(1, 1, 'Project_Guidelines_V1.pdf', 'demo_doc_1.txt', 'pdf', 245000, 'completed',
'All project groups must submit the final project report by 25 August 2026. Group leaders are required to upload the report to the department portal before 5:00 PM. Each group must also prepare a presentation for the final review. Failure to submit the report before the deadline may result in a penalty of 10 marks per day. The project report must be minimum 60 pages and should include abstract, introduction, methodology, results, and conclusion chapters. Students must use the provided LaTeX template. All group members must be present during the final presentation. Registration for the presentation slot must be completed by 20 August 2026 through the department website.',
'• Final project report due 25 August 2026\n• Group leaders upload to portal before 5 PM\n• Prepare presentation for final review\n• Late submission penalty: 10 marks/day\n• Minimum 60 pages required with LaTeX template',
3, 'vg-001'),

(2, 1, 'Examination_Notice_2026.pdf', 'demo_doc_2.txt', 'pdf', 89000, 'completed',
'EXAMINATION NOTICE - Semester VI End Examination. All students of Semester VI must register for the end semester examination before 15 August 2026. Registration is mandatory. Students who fail to register will not be permitted to appear for the examination. The examination fee of Rs. 1500 must be paid online through the student portal. The examination schedule will be released on 1 September 2026. Students must carry their hall ticket and college ID for the examination. Any student found without valid ID will be immediately disqualified. Practical examinations will begin from 28 August 2026.',
'• Register for Semester VI exam before 15 August 2026\n• Examination fee Rs. 1500 to be paid online\n• Hall ticket and ID mandatory for exams\n• Practical exams start 28 August 2026',
2, 'vg-002'),

(3, 1, 'Seminar_Circular.pdf', 'demo_doc_3.txt', 'pdf', 124000, 'completed',
'SEMINAR CIRCULAR - Department of Computer Science. The department is organizing a two-day technical seminar on Artificial Intelligence and Machine Learning on 22-23 August 2026. All final year students are required to attend both days of the seminar. Attendance will be marked and absentees will be penalized. Students are encouraged to submit research paper abstracts by 18 August 2026. Selected abstracts will be published in the seminar proceedings. Each participant must register online by 16 August 2026. The registration fee is Rs. 200 for students. Group coordinators must submit the list of attendees from their groups by 14 August 2026.',
'• AI/ML Seminar on 22-23 August 2026\n• Final year student attendance mandatory\n• Submit research abstracts by 18 August 2026\n• Register online by 16 August 2026\n• Group coordinators submit attendee lists by 14 August 2026',
2, NULL),

(4, 1, 'Assignment_Notice.pdf', 'demo_doc_4.txt', 'pdf', 67000, 'completed',
'ASSIGNMENT NOTICE - Data Structures and Algorithms. Assignment 3 must be submitted by 17 August 2026 before 11:59 PM. The assignment covers topics from Unit 4: Graph Algorithms and Unit 5: Dynamic Programming. Students must submit handwritten solutions in a single PDF file. Plagiarism will result in zero marks for all involved students. Late submission will not be accepted. Assignment must include student name, roll number, and department on the first page. Students should attempt all 8 questions. Any doubts must be clarified with the subject teacher before 14 August 2026.',
'• Assignment 3 due 17 August 2026 by 11:59 PM\n• Topics: Graph Algorithms and Dynamic Programming\n• Handwritten solutions in PDF format\n• Plagiarism results in zero marks\n• All 8 questions must be attempted',
1, NULL),

(5, 1, 'Internship_Guidelines.pdf', 'demo_doc_5.txt', 'pdf', 156000, 'completed',
'INTERNSHIP GUIDELINES - Semester V Industry Internship. All Semester V students must complete a minimum 45-day industry internship between November 2026 and January 2027. Students must submit the internship offer letter to the Training and Placement cell before 30 October 2026. Weekly progress reports must be submitted every Friday during the internship period. The final internship report and completion certificate must be submitted within 15 days of completing the internship. Students who fail to complete the internship will not be eligible for their degree. A faculty mentor will be assigned to each student. Students must inform their faculty mentor in case of any issues. The internship will carry 6 credits toward the degree.',
'• 45-day industry internship required (Nov 2026-Jan 2027)\n• Submit offer letter to T&P cell by 30 October 2026\n• Weekly progress reports every Friday\n• Final report due within 15 days of completion\n• 6 credits toward degree',
4, NULL)
ON DUPLICATE KEY UPDATE id=id;

-- ============================================================
-- DOCUMENT PAGES
-- ============================================================
INSERT INTO document_pages (document_id, page_number, page_text) VALUES
(1, 1, 'All project groups must submit the final project report by 25 August 2026. Group leaders are required to upload the report to the department portal before 5:00 PM. Each group must also prepare a presentation for the final review. Failure to submit the report before the deadline may result in a penalty of 10 marks per day.'),
(1, 2, 'The project report must be minimum 60 pages and should include abstract, introduction, methodology, results, and conclusion chapters. Students must use the provided LaTeX template.'),
(1, 3, 'All group members must be present during the final presentation. Registration for the presentation slot must be completed by 20 August 2026 through the department website.'),
(2, 1, 'EXAMINATION NOTICE - Semester VI End Examination. All students of Semester VI must register for the end semester examination before 15 August 2026. Registration is mandatory. Students who fail to register will not be permitted to appear for the examination.'),
(2, 2, 'The examination fee of Rs. 1500 must be paid online through the student portal. The examination schedule will be released on 1 September 2026. Students must carry their hall ticket and college ID for the examination. Practical examinations will begin from 28 August 2026.'),
(3, 1, 'SEMINAR CIRCULAR - Department of Computer Science. The department is organizing a two-day technical seminar on Artificial Intelligence and Machine Learning on 22-23 August 2026. All final year students are required to attend both days of the seminar.'),
(3, 2, 'Students are encouraged to submit research paper abstracts by 18 August 2026. Selected abstracts will be published in the seminar proceedings. Each participant must register online by 16 August 2026. Group coordinators must submit the list of attendees from their groups by 14 August 2026.'),
(4, 1, 'ASSIGNMENT NOTICE - Data Structures and Algorithms. Assignment 3 must be submitted by 17 August 2026 before 11:59 PM. The assignment covers topics from Unit 4: Graph Algorithms and Unit 5: Dynamic Programming. Plagiarism will result in zero marks for all involved students. Late submission will not be accepted.'),
(5, 1, 'INTERNSHIP GUIDELINES - Semester V Industry Internship. All Semester V students must complete a minimum 45-day industry internship between November 2026 and January 2027. Students must submit the internship offer letter to the Training and Placement cell before 30 October 2026.'),
(5, 2, 'Weekly progress reports must be submitted every Friday during the internship period. The final internship report and completion certificate must be submitted within 15 days of completing the internship.'),
(5, 3, 'Students who fail to complete the internship will not be eligible for their degree. A faculty mentor will be assigned to each student.'),
(5, 4, 'The internship will carry 6 credits toward the degree. Students must inform their faculty mentor in case of any issues.')
ON DUPLICATE KEY UPDATE page_number=page_number;

-- ============================================================
-- ACTION ITEMS (Realistic extracted actions)
-- ============================================================
INSERT INTO action_items (id, document_id, user_id, title, description, deadline, priority, status, responsible_person, confidence_score, source_page, source_text, extraction_method, has_warning, warning_text) VALUES

-- Document 1: Project Guidelines
(1, 1, 1, 'Submit Final Project Report', 'All project groups must submit the final project report to the department portal. Report must be minimum 60 pages using the provided LaTeX template.', '2026-08-25 17:00:00', 'high', 'pending', 'Project Groups', 0.95, 1, 'All project groups must submit the final project report by 25 August 2026.', 'nlp', TRUE, 'Failure to submit the report before the deadline may result in a penalty of 10 marks per day.'),

(2, 1, 1, 'Upload Report to Department Portal', 'Group leaders must upload the final report to the department portal before 5:00 PM on the submission date.', '2026-08-25 17:00:00', 'high', 'pending', 'Group Leaders', 0.92, 1, 'Group leaders are required to upload the report to the department portal before 5:00 PM.', 'nlp', FALSE, NULL),

(3, 1, 1, 'Prepare Final Presentation', 'Each group must prepare a presentation for the final project review. All group members must be present.', '2026-08-25 00:00:00', 'high', 'pending', 'Each Project Group', 0.88, 1, 'Each group must also prepare a presentation for the final review.', 'nlp', FALSE, NULL),

(4, 1, 1, 'Register for Presentation Slot', 'Register for the final presentation time slot through the department website.', '2026-08-20 00:00:00', 'medium', 'pending', 'Group Leaders', 0.85, 3, 'Registration for the presentation slot must be completed by 20 August 2026 through the department website.', 'nlp', FALSE, NULL),

(5, 1, 1, 'Use LaTeX Template for Report', 'The project report must use the provided LaTeX template. Download from department portal.', NULL, 'medium', 'pending', 'All Students', 0.78, 2, 'Students must use the provided LaTeX template.', 'rule_based', FALSE, NULL),

-- Document 2: Examination Notice
(6, 2, 1, 'Register for Semester VI Examination', 'Register for the end semester examination. Registration is mandatory - failure to register means you cannot appear for the exam.', '2026-08-15 23:59:00', 'high', 'overdue', 'All Semester VI Students', 0.97, 1, 'All students of Semester VI must register for the end semester examination before 15 August 2026.', 'nlp', TRUE, 'Students who fail to register will not be permitted to appear for the examination.'),

(7, 2, 1, 'Pay Examination Fee', 'Pay the examination fee of Rs. 1500 online through the student portal.', '2026-08-15 23:59:00', 'high', 'overdue', 'All Students', 0.91, 2, 'The examination fee of Rs. 1500 must be paid online through the student portal.', 'nlp', FALSE, NULL),

(8, 2, 1, 'Arrange Hall Ticket and College ID', 'Ensure hall ticket and college ID are ready for examination day.', '2026-09-01 00:00:00', 'medium', 'pending', 'All Students', 0.82, 2, 'Students must carry their hall ticket and college ID for the examination.', 'rule_based', TRUE, 'Any student found without valid ID will be immediately disqualified.'),

-- Document 3: Seminar Circular
(9, 3, 1, 'Register for AI/ML Seminar', 'Register online for the two-day AI/ML technical seminar. Registration fee Rs. 200.', '2026-08-16 23:59:00', 'high', 'overdue', 'All Final Year Students', 0.93, 2, 'Each participant must register online by 16 August 2026.', 'nlp', FALSE, NULL),

(10, 3, 1, 'Submit Research Paper Abstract', 'Submit abstract for the seminar proceedings. Selected abstracts will be published.', '2026-08-18 23:59:00', 'medium', 'pending', 'Students', 0.79, 2, 'Students are encouraged to submit research paper abstracts by 18 August 2026.', 'nlp', FALSE, NULL),

(11, 3, 1, 'Submit Group Attendee List', 'Group coordinators must submit the list of all attendees from their group.', '2026-08-14 23:59:00', 'high', 'overdue', 'Group Coordinators', 0.90, 2, 'Group coordinators must submit the list of attendees from their groups by 14 August 2026.', 'nlp', FALSE, NULL),

(12, 3, 1, 'Attend AI/ML Seminar (Day 1 and Day 2)', 'Attendance is mandatory for both days of the seminar. Absentees will be penalized.', '2026-08-22 09:00:00', 'high', 'pending', 'All Final Year Students', 0.95, 1, 'All final year students are required to attend both days of the seminar.', 'nlp', TRUE, 'Attendance will be marked and absentees will be penalized.'),

-- Document 4: Assignment Notice
(13, 4, 1, 'Submit Assignment 3 (Data Structures)', 'Submit handwritten solutions as a PDF file. Include name, roll number, and department on page 1. Attempt all 8 questions.', '2026-08-17 23:59:00', 'high', 'overdue', 'All Students', 0.96, 1, 'Assignment 3 must be submitted by 17 August 2026 before 11:59 PM.', 'nlp', TRUE, 'Late submission will not be accepted. Plagiarism will result in zero marks for all involved students.'),

(14, 4, 1, 'Clarify Doubts with Subject Teacher', 'Approach subject teacher for any doubts before the deadline.', '2026-08-14 17:00:00', 'low', 'overdue', 'Students', 0.71, 1, 'Any doubts must be clarified with the subject teacher before 14 August 2026.', 'rule_based', FALSE, NULL),

-- Document 5: Internship Guidelines
(15, 5, 1, 'Submit Internship Offer Letter', 'Submit the industry internship offer letter to the Training and Placement cell.', '2026-10-30 17:00:00', 'high', 'pending', 'All Semester V Students', 0.94, 1, 'Students must submit the internship offer letter to the Training and Placement cell before 30 October 2026.', 'nlp', FALSE, NULL),

(16, 5, 1, 'Submit Weekly Progress Reports', 'Submit weekly progress reports every Friday throughout the internship period.', NULL, 'medium', 'pending', 'All Interns', 0.87, 2, 'Weekly progress reports must be submitted every Friday during the internship period.', 'nlp', FALSE, NULL),

(17, 5, 1, 'Submit Final Internship Report', 'Submit the final internship report and completion certificate within 15 days of completing the internship.', NULL, 'high', 'pending', 'All Students', 0.89, 2, 'The final internship report and completion certificate must be submitted within 15 days of completing the internship.', 'nlp', TRUE, 'Students who fail to complete the internship will not be eligible for their degree.')
ON DUPLICATE KEY UPDATE id=id;

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
INSERT INTO notifications (user_id, action_item_id, title, message, notification_type, is_read, scheduled_for) VALUES
(1, 6, 'Overdue: Exam Registration', 'Register for Semester VI Examination is overdue. Please take immediate action.', 'overdue', FALSE, NOW()),
(1, 13, 'Overdue: Assignment 3 Submission', 'Assignment 3 (Data Structures) submission deadline has passed.', 'overdue', FALSE, NOW()),
(1, 11, 'Overdue: Group Attendee List', 'Group coordinators must submit attendee list - deadline passed.', 'overdue', FALSE, NOW()),
(1, 1, 'Upcoming Deadline: Project Report', 'Submit Final Project Report is due on 25 August 2026. 13 days remaining.', 'deadline_reminder', FALSE, NOW()),
(1, 4, 'Upcoming Deadline: Presentation Slot Registration', 'Register for Presentation Slot is due on 20 August 2026. 8 days remaining.', 'deadline_reminder', TRUE, NOW()),
(1, 12, 'Upcoming: AI/ML Seminar', 'AI/ML Seminar is on 22-23 August 2026. Ensure attendance.', 'deadline_reminder', TRUE, NOW()),
(1, NULL, 'Analysis Complete', '5 documents have been analyzed. 17 action items detected.', 'analysis_complete', TRUE, NOW()),
(1, NULL, '3 High Priority Tasks Need Attention', 'You have 3 high-priority tasks with upcoming deadlines.', 'high_priority', FALSE, NOW())
ON DUPLICATE KEY UPDATE user_id=user_id;
