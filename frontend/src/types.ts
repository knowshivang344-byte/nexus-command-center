export type SectionId =
  | 'dashboard'
  | 'projects'
  | 'certificates'
  | 'resumes'
  | 'skills'
  | 'resources'
  | 'notes'
  | 'snippets'
  | 'learning'
  | 'jobs'
  | 'interview'
  | 'vault'
  | 'timeline'
  | 'settings';

export interface DashboardSectionConfig {
  id: string;
  label: string;
  visible: boolean;
}

export interface ProfileSettings {
  id: string;
  name: string;
  tagline: string;
  photo_file_id: string | null;
  university: string;
  degree: string;
  specialization: string;
  current_semester: string;
  cgpa: string;
  career_interests: string[];
  github_url: string;
  linkedin_url: string;
  bio: string;
  theme: 'dark' | 'light';
  accent_color: 'indigo' | 'emerald' | 'cyan' | 'amber' | 'rose';
  sidebar_collapsed: boolean;
  dashboard_layout: DashboardSectionConfig[];
  last_backup_at: string | null;
  last_backup_status: string | null;
  updated_at: string | null;
}

export interface VaultFolder {
  id: string;
  name: string;
  parent_id: string | null;
  created_at: string;
}

export interface VaultFile {
  id: string;
  filename: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  storage_path: string;
  sha256: string | null;
  folder_id: string | null;
  category: string;
  tags: string[];
  description: string;
  last_opened_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Certificate {
  id: string;
  name: string;
  issuer: string;
  category: string;
  completion_date: string | null;
  expiration_date: string | null;
  credential_id: string;
  verification_url: string;
  file_id: string | null;
  file: VaultFile | null;
  description: string;
  skills_covered: string[];
  tags: string[];
  notes: string;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProjectAttachment {
  id: string;
  project_id: string;
  file_id: string;
  attachment_type: string;
  caption: string;
  created_at: string;
  file: VaultFile | null;
}

export interface Project {
  id: string;
  name: string;
  category: string;
  short_description: string;
  detailed_description: string;
  problem_statement: string;
  proposed_solution: string;
  architecture: string;
  tech_stack: string[];
  key_features: string[];
  my_contribution: string;
  status: string;
  start_date: string | null;
  completion_date: string | null;
  github_url: string;
  live_url: string;
  docs_url: string;
  is_featured: boolean;
  personal_notes: string;
  future_improvements: string;
  related_certificate_ids: string[];
  related_skill_ids: string[];
  attachments: ProjectAttachment[];
  created_at: string;
  updated_at: string;
}

export interface Resume {
  id: string;
  title: string;
  target_role: string;
  version: string;
  upload_date: string | null;
  file_id: string | null;
  file: VaultFile | null;
  cover_letter_file_id: string | null;
  cover_letter_file: VaultFile | null;
  cover_letter_text: string;
  description: string;
  relevant_skills: string[];
  related_project_ids: string[];
  notes: string;
  tailored_jd: string;
  application_notes: string;
  status: 'Draft' | 'Active' | 'Archived';
  is_primary: boolean;
  parent_resume_id: string | null;
  structured_content: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  proficiency: number;
  learning_status: string;
  related_project_ids: string[];
  related_certificate_ids: string[];
  resource_ids: string[];
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Resource {
  id: string;
  title: string;
  url: string;
  description: string;
  category: string;
  tags: string[];
  resource_type: string;
  related_skill_id: string | null;
  related_project_id: string | null;
  notes: string;
  is_favorite: boolean;
  status: 'To Learn' | 'Currently Learning' | 'Completed';
  last_opened_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  is_pinned: boolean;
  is_favorite: boolean;
  related_project_id: string | null;
  related_skill_id: string | null;
  related_resource_id: string | null;
  related_note_ids: string[];
  created_at: string;
  updated_at: string;
}

export interface Snippet {
  id: string;
  title: string;
  language: string;
  category: string;
  code: string;
  description: string;
  tags: string[];
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

export interface LearningTopic {
  id: string;
  path_id: string;
  parent_topic_id: string | null;
  title: string;
  status: 'Not Started' | 'Learning' | 'Completed';
  notes: string;
  target_date: string | null;
  completed_at: string | null;
  resource_ids: string[];
  certificate_id: string | null;
  project_id: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface LearningPath {
  id: string;
  title: string;
  category: string;
  description: string;
  target_date: string | null;
  topics: LearningTopic[];
  created_at: string;
  updated_at: string;
}

export interface DailyFocusItem {
  id: string;
  title: string;
  is_done: boolean;
  priority: string;
  linked_type: string | null;
  linked_id: string | null;
  created_at: string;
}

export interface JobApplication {
  id: string;
  company: string;
  job_title: string;
  role_category: string;
  job_description: string;
  application_url: string;
  date_applied: string | null;
  status: string;
  required_skills: string[];
  resume_id: string | null;
  interview_date: string | null;
  notes: string;
  recruiter_name: string;
  recruiter_contact: string;
  created_at: string;
  updated_at: string;
}

export interface InterviewQuestion {
  id: string;
  question: string;
  answer: string;
  my_explanation: string;
  category: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  status: 'To Learn' | 'Practiced' | 'Mastered';
  is_bookmarked: boolean;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface TimelineEvent {
  id: string;
  title: string;
  event_type: string;
  event_date: string;
  description: string;
  entity_type: string | null;
  entity_id: string | null;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  entity_title: string;
  created_at: string;
}

export interface DashboardData {
  stats: {
    certificates: number;
    projects: number;
    skills: number;
    resumes: number;
    resources: number;
    active_learning_goals: number;
  };
  recent_files: Array<{
    id: string;
    original_name: string;
    category: string;
    mime_type: string;
    size_bytes: number;
    created_at: string;
  }>;
  recent_projects: Array<{
    id: string;
    name: string;
    category: string;
    status: string;
    updated_at: string;
  }>;
  recent_certificates: Array<{
    id: string;
    name: string;
    issuer: string;
    category: string;
    completion_date: string | null;
  }>;
  favorite_resources: Array<{
    id: string;
    title: string;
    url: string;
    resource_type: string;
    category: string;
  }>;
  pinned_notes: Array<{
    id: string;
    title: string;
    category: string;
    updated_at: string;
  }>;
  activities: ActivityLog[];
  daily_focus: DailyFocusItem[];
}

export const CERTIFICATE_CATEGORIES = [
  'Cybersecurity',
  'Networking',
  'Linux',
  'Programming',
  'Cloud Computing',
  'Artificial Intelligence / Machine Learning',
  'Software Development',
  'Professional Development',
  'Other',
];

export const PROJECT_CATEGORIES = [
  'Cybersecurity',
  'Digital Forensics',
  'SIEM / SOC',
  'AI / Machine Learning',
  'Web Development',
  'Data Science',
  'Finance / Analytics',
  'Other',
];

export const PROJECT_STATUSES = [
  'Planning',
  'In Progress',
  'Completed',
  'On Hold',
  'Archived',
];

export const RESUME_ROLES = [
  'Cybersecurity Analyst',
  'SOC Analyst',
  'Penetration Tester',
  'Security Engineer',
  'Software Developer',
  'Java Developer',
  'General / All-purpose Resume',
  'Custom Role',
];

export const SKILL_CATEGORIES = ['Cybersecurity', 'Programming', 'Tools', 'Other'];

export const RESOURCE_TYPES = [
  'Websites',
  'YouTube videos',
  'Courses',
  'Documentation',
  'GitHub repositories',
  'PDFs',
  'Articles',
  'Books',
  'Cheat sheets',
  'Tools',
  'Practice platforms',
  'Online labs',
];

export const RESOURCE_CATEGORIES = [
  'Cybersecurity',
  'Ethical Hacking',
  'Networking',
  'Linux',
  'Digital Forensics',
  'SOC / SIEM',
  'Programming',
  'DSA',
  'Cloud Computing',
  'AI / ML',
  'Interview Preparation',
  'Aptitude',
  'University Academics',
];

export const NOTE_CATEGORIES = [
  'Cybersecurity Notes',
  'Linux Commands',
  'Networking',
  'Nmap Commands',
  'Burp Suite',
  'SQL Injection',
  'Digital Forensics',
  'Wazuh Rules',
  'Python',
  'Java DSA',
  'Interview Preparation',
  'University Notes',
];

export const JOB_STATUSES = [
  'Interested',
  'Preparing',
  'Applied',
  'Online Assessment',
  'Interview',
  'Selected',
  'Rejected',
  'On Hold',
];

export const INTERVIEW_CATEGORIES = [
  'HR Interview',
  'Personal Introduction',
  'Cybersecurity Fundamentals',
  'Networking',
  'Linux',
  'SOC Analyst Questions',
  'Penetration Testing',
  'Digital Forensics',
  'Java',
  'DSA',
  'DBMS',
  'Operating Systems',
  'Computer Networks',
  'Aptitude',
  'Group Discussion',
];

export const VAULT_CATEGORIES = [
  'Certificates',
  'Resumes',
  'Cover Letters',
  'Project Documentation',
  'PDFs',
  'Images',
  'Academic Documents',
  'Miscellaneous',
];
