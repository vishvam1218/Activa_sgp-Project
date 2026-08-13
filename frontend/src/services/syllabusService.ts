import apiClient from './apiClient';
import type { ApiResponse, Course, StudyTask, SyllabusDetectionResult, ExamReadiness } from '@/types';

export const syllabusService = {
  async analyze(documentId: number): Promise<ApiResponse<SyllabusDetectionResult>> {
    const resp = await apiClient.post('/syllabus/analyze', { document_id: documentId });
    return resp.data;
  },

  async listCourses(): Promise<ApiResponse<{ courses: Course[] }>> {
    const resp = await apiClient.get('/syllabus/courses');
    return resp.data;
  },

  async getCourse(id: number): Promise<ApiResponse<Course>> {
    const resp = await apiClient.get(`/syllabus/courses/${id}`);
    return resp.data;
  },

  async confirmSyllabus(data: any): Promise<ApiResponse<Course>> {
    const resp = await apiClient.post('/syllabus/courses/0/confirm', data);
    return resp.data;
  },

  async generateTasks(courseId: number): Promise<ApiResponse<{ generated_count: number }>> {
    const resp = await apiClient.post(`/syllabus/courses/${courseId}/generate-tasks`);
    return resp.data;
  },

  async generateStudyPlan(config: {
    course_id?: number;
    start_date: string;
    target_date: string;
    hours_per_day: number;
    days_per_week: number;
  }): Promise<ApiResponse<any>> {
    const resp = await apiClient.post('/syllabus/study-plan/generate', config);
    return resp.data;
  },

  async getStudyPlan(courseId?: number): Promise<ApiResponse<{ study_tasks: StudyTask[] }>> {
    const resp = await apiClient.get('/syllabus/study-plan', {
      params: courseId ? { course_id: courseId } : {},
    });
    return resp.data;
  },

  async updateStudyTask(id: number, data: Partial<StudyTask>): Promise<ApiResponse<StudyTask>> {
    const resp = await apiClient.patch(`/syllabus/study-tasks/${id}`, data);
    return resp.data;
  },

  async updateTaskStatus(id: number, status: 'pending' | 'completed', scheduleRevisions = true): Promise<ApiResponse<StudyTask>> {
    const resp = await apiClient.patch(`/syllabus/study-tasks/${id}/status`, {
      status,
      schedule_revisions: scheduleRevisions,
    });
    return resp.data;
  },

  async deleteStudyTask(id: number): Promise<ApiResponse> {
    const resp = await apiClient.delete(`/syllabus/study-tasks/${id}`);
    return resp.data;
  },

  async getCourseProgress(id: number): Promise<ApiResponse<{ course: Course; exam_readiness: ExamReadiness }>> {
    const resp = await apiClient.get(`/syllabus/courses/${id}/progress`);
    return resp.data;
  },
};
