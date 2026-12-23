export interface User {
  id: string;
  username: string;
  email: string | null;
  display_name: string;
  role: "ADMIN" | "OPERATOR" | "REVIEWER";
  is_active: boolean;
  last_login_at: string | null;
}

export interface AuthResponse {
  user: User;
  csrf_token: string;
}

export interface RecentJobItem {
  job_id: string;
  image_id: string;
  project_id: string;
  project_name: string;
  component_type_name: string;
  original_filename: string;
  status: string;
  active_dot_count: number;
  updated_at: string;
}

export interface DashboardSummary {
  total_projects: number;
  total_images: number;
  total_counting_jobs: number;
  total_active_dots: number;
  recent_activities: RecentJobItem[];
}

export interface Project {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  status: "ACTIVE" | "ARCHIVED";
  created_at: string;
  updated_at: string;
  image_count: number;
  total_active_dots: number;
}

export interface ComponentType {
  id: string;
  code: string | null;
  name: string;
  category: string | null;
  unit_label: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ComponentImage {
  id: string;
  project_id: string;
  component_type_id: string;
  component_type_name: string | null;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
  width_px: number;
  height_px: number;
  created_at: string;
  updated_at: string;
  counting_job_id: string | null;
  job_status: string | null;
  active_dot_count: number;
  low_resolution_warning: boolean;
}

export interface CountingJob {
  id: string;
  image_id: string;
  project_id: string;
  component_type_id: string;
  project_name: string | null;
  component_type_name: string | null;
  original_filename: string | null;
  width_px: number | null;
  height_px: number | null;
  status: string;
  counting_method: string;
  active_dot_count: number;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface PointAnnotation {
  id: string;
  counting_job_id: string;
  client_point_id: string | null;
  x_normalized: number;
  y_normalized: number;
  status: "ACTIVE" | "DELETED";
  source: "MANUAL" | "AI_SUGGESTED";
  label: string | null;
  created_at: string;
  updated_at: string;
}

export interface AnnotationListResponse {
  job_id: string;
  version: number;
  active_count: number;
  status: string;
  points: PointAnnotation[];
}
