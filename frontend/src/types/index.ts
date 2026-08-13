// ============================================================
// CORE TYPES
// ============================================================

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'student' | 'faculty' | 'admin';
  avatar_url?: string;
  created_at: string;
}

export interface Document {
  id: number;
  user_id: number;
  original_filename: string;
  file_type: 'pdf' | 'docx' | 'txt';
  file_size: number;
  upload_date: string;
  processing_status: 'uploaded' | 'processing' | 'completed' | 'failed';
  summary?: string;
  page_count?: number;
  version_group_id?: string;
  created_at: string;
  updated_at: string;
  action_count: number;
}

export interface DocumentPage {
  id: number;
  document_id: number;
  page_number: number;
  page_text: string;
}

export interface ActionItem {
  id: number;
  document_id: number;
  user_id: number;
  title: string;
  description?: string;
  deadline?: string;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'in_progress' | 'completed' | 'overdue';
  responsible_person?: string;
  confidence_score?: number;
  source_page?: number;
  source_text?: string;
  extraction_method: 'rule_based' | 'nlp' | 'ml' | 'manual' | 'llm';
  has_warning: boolean;
  warning_text?: string;
  created_at: string;
  updated_at: string;
  document_name?: string;
}

export interface Notification {
  id: number;
  user_id: number;
  action_item_id?: number;
  title: string;
  message: string;
  notification_type: 'deadline_reminder' | 'overdue' | 'system' | 'analysis_complete' | 'high_priority';
  is_read: boolean;
  scheduled_for?: string;
  created_at: string;
}

export interface SearchResult {
  query: string;
  total: number;
  documents: Document[];
  tasks: ActionItem[];
}

export interface DashboardStats {
  total_documents: number;
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
  due_soon: number;
}

export interface DashboardData {
  stats: DashboardStats;
  upcoming_deadlines: ActionItem[];
  attention_required: ActionItem[];
  recent_documents: Document[];
  priority_distribution: {
    high: number;
    medium: number;
    low: number;
  };
}

export interface AnalysisResult {
  document: Document;
  action_items: ActionItem[];
  warnings: Array<{ text: string; sentence: string }>;
  page_count: number;
  summary: string;
}

export interface ComparisonResult {
  document_a: { id: number; name: string };
  document_b: { id: number; name: string };
  text_diff: {
    added: string[];
    removed: string[];
    changed: Array<{ from: string; to: string }>;
    similarity_percent: number;
    diff_text: string;
  };
  action_diff: {
    new_actions: ActionItem[];
    removed_actions: ActionItem[];
    changed_actions: Array<{
      title: string;
      changes: Record<string, { from: string; to: string }>;
    }>;
  };
}

// ============================================================
// API RESPONSE TYPES
// ============================================================

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: string[];
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  pages: number;
  current_page: number;
}

// ============================================================
// FORM TYPES
// ============================================================

export interface LoginFormData {
  email: string;
  password: string;
}

export interface RegisterFormData {
  name: string;
  email: string;
  password: string;
  confirm_password: string;
  role: 'student' | 'faculty' | 'admin';
}

export interface TaskFormData {
  title: string;
  description?: string;
  deadline?: string;
  priority: 'low' | 'medium' | 'high';
  responsible_person?: string;
  document_id?: number;
}

export interface SyllabusTask {
  id: string;
  task_number: string;
  title: string;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Advanced';
  difficulty_badge: 'green' | 'amber' | 'red' | 'purple';
  difficulty_score: number;
  difficulty_reason: string;
  estimated_hours: number;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'completed';
  unit_name: string;
}

export interface SyllabusUnit {
  unit_number: string;
  title: string;
  description: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Advanced';
  difficulty_badge: 'green' | 'amber' | 'red' | 'purple';
  difficulty_score: number;
  difficulty_reason: string;
  estimated_hours: number;
  task_count: number;
  tasks: SyllabusTask[];
}

export interface Subtopic {
  id?: number;
  topic_id?: number;
  title: string;
  description?: string;
  source_page?: number;
  source_text?: string;
}

export interface Topic {
  id?: number;
  unit_id?: number;
  title: string;
  description?: string;
  topic_type: 'theory' | 'programming' | 'mathematical' | 'practical';
  hours: number;
  status: 'not_started' | 'in_progress' | 'completed';
  source_page?: number;
  source_text?: string;
  confidence_score?: number;
  total_tasks?: number;
  completed_tasks?: number;
  subtopics?: Subtopic[];
  study_tasks?: StudyTask[];
}

export interface Unit {
  id?: number;
  course_id?: number;
  unit_number: string;
  title: string;
  description?: string;
  hours: number;
  source_page?: number;
  source_text?: string;
  confidence_score?: number;
  total_topics?: number;
  completed_topics?: number;
  pending_topics?: number;
  progress_percent?: number;
  topics?: Topic[];
}

export interface Course {
  id: number;
  user_id: number;
  document_id?: number;
  course_name: string;
  course_code?: string;
  department?: string;
  semester?: string;
  academic_year?: string;
  credits?: number;
  total_hours?: number;
  theory_hours?: number;
  practical_hours?: number;
  prerequisites?: string;
  objectives?: string;
  outcomes?: string;
  description?: string;
  exam_date?: string;
  total_units: number;
  total_topics: number;
  completed_topics: number;
  progress_percent: number;
  created_at?: string;
  units?: Unit[];
}

export interface StudyTask {
  id: number;
  user_id: number;
  course_id: number;
  unit_id: number;
  topic_id: number;
  title: string;
  description?: string;
  task_type: 'study' | 'practice' | 'revision' | 'implementation' | 'assessment';
  priority: 'high' | 'medium' | 'low';
  status: 'pending' | 'completed';
  scheduled_date?: string;
  estimated_minutes: number;
  completed_at?: string;
  created_at?: string;
}

export interface SyllabusDetectionResult {
  document_id: number;
  document_name: string;
  detection: {
    document_type: string;
    confidence: number;
    confidence_percent: number;
    is_syllabus: boolean;
    needs_user_confirmation: boolean;
    scores: Record<string, number>;
  };
  extraction: {
    course_name: string;
    course_code: string;
    department: string;
    semester: string;
    academic_year: string;
    credits?: number;
    total_hours: number | string;
    theory_hours: number | string;
    practical_hours: number | string;
    prerequisites: string;
    objectives: string;
    outcomes: string;
    description: string;
    suggested_books: string;
    total_units: number;
    total_topics: number;
    units: Unit[];
  };
}

export interface SyllabusTaskSheet {
  is_syllabus: boolean;
  confidence_score: number;
  total_units: number;
  total_tasks: number;
  total_estimated_hours: number;
  overall_difficulty: 'Easy' | 'Medium' | 'Hard' | 'Advanced';
  overall_difficulty_badge: 'green' | 'amber' | 'red' | 'purple';
  overall_difficulty_score: number;
  units: SyllabusUnit[];
}

export interface ExamReadiness {
  readiness_score: number;
  status_label: string;
  days_remaining?: number;
  completed_topics: number;
  total_topics: number;
  warning?: string;
}


