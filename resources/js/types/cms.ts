export interface CmsProgram {
  id: number;
  department_id: number;
  slug: string;
  name: string;
  name_en?: string | null;
  degree_title: string;
  degree_title_en?: string | null;
  description?: string | null;
  duration_years: number;
  semesters_count: number;
  total_units?: number | null;
  field_training_units?: number | null;
  graduation_project_units?: number | null;
  project_min_units?: number | null;
  min_credits_per_term?: number | null;
  max_credits_per_term?: number | null;
  instruction_languages?: string | null;
  careers?: string[] | null;
  accreditation_status: 'none' | 'pending' | 'accredited';
  accredited_at?: string | null;
  accreditation_ref?: string | null;
  accepts_applications: boolean;
  is_active: boolean;
  sort_order: number;
  department?: CmsDepartment;
  subjects?: Array<CmsSubject & { pivot: { type: 'required' | 'elective'; category?: string | null; study_year?: number | null } }>;
  levels?: Array<CmsLevel & { students_count?: number }>;
  levels_count?: number;
  students_count?: number;
  subjects_count?: number;
}

export interface CmsFacility {
  id: number;
  department_id?: number | null;
  type: 'lab' | 'classroom' | 'training_ground' | 'library' | 'cloud_environment' | 'other';
  name: string;
  code?: string | null;
  capacity?: number | null;
  description?: string | null;
  is_active: boolean;
  department?: CmsDepartment;
  schedules_count?: number;
}

export interface CmsTeacher {
  id: number;
  user_id?: number | null;
  department_id?: number | null;
  academic_rank?: string | null;
  name: string;
  email?: string | null;
  phone?: string | null;
  specialization?: string | null;
  qualification?: string | null;
  join_date?: string | null;
  status: 'active' | 'suspended' | 'resigned';
  user?: { id: number; name: string; email: string };
  department?: CmsDepartment | null;
  schedules_count?: number;
}

export interface CmsDepartment {
  id: number;
  name: string;
  name_en?: string | null;
  slug?: string | null;
  head_id?: number | null;
  description?: string | null;
  vision?: string | null;
  mission?: string | null;
  objectives?: string[] | null;
  address?: string | null;
  email?: string | null;
  phone?: string | null;
  sort_order?: number;
  is_active?: boolean;
  image?: string | null;
  head?: CmsTeacher | null;
  programs?: CmsProgram[];
  facilities?: CmsFacility[];
  levels_count?: number;
  subjects_count?: number;
  programs_count?: number;
  teachers_count?: number;
}

export interface CmsLevel {
  id: number;
  department_id: number;
  program_id?: number | null;
  year: number;
  semester_number?: number | null;
  section: string;
  capacity: number;
  department?: CmsDepartment;
  program?: CmsProgram | null;
  students_count?: number;
}

export interface CmsSubject {
  id: number;
  department_id: number | null;
  code: string;
  name: string;
  name_en?: string | null;
  credits: number;
  theory_hours?: number;
  practical_hours?: number;
  has_lab: boolean;
  semester: 'first' | 'second' | 'summer';
  instruction_language?: 'ar' | 'en' | 'both';
  is_active?: boolean;
  description?: string | null;
  department?: CmsDepartment | null;
  programs?: CmsProgram[];
  prerequisites?: Array<{ id: number; code: string; name: string; name_en?: string | null }>;
  enrollments_count?: number;
}

export interface CmsStudent {
  id: number;
  user_id?: number | null;
  student_no: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  level_id: number;
  program_id?: number | null;
  advisor_id?: number | null;
  admission_type?: 'new' | 'transfer';
  is_international?: boolean;
  nationality?: string | null;
  national_id?: string | null;
  passport_no?: string | null;
  previous_qualification?: 'secondary_science' | 'technical_diploma' | 'other' | null;
  previous_institution?: string | null;
  qualification_year?: number | null;
  graduated_at?: string | null;
  graduation_gpa?: number | null;
  enrollment_date: string;
  status: 'active' | 'suspended' | 'graduated' | 'withdrawn';
  gender?: 'male' | 'female' | null;
  birth_date?: string | null;
  address?: string | null;
  photo?: string | null;
  level?: CmsLevel;
  program?: CmsProgram | null;
  advisor?: CmsTeacher | null;
  user?: { id: number; name: string; email: string };
  enrollments_count?: number;
  enrollments?: CmsEnrollment[];
}

export interface CmsGrade {
  id: number;
  enrollment_id: number;
  midterm?: number | null;
  final?: number | null;
  assignments?: number | null;
  projects?: number | null;
  participation?: number | null;
  total?: number | null;
  grade_letter?: string | null;
  entered_by?: number | null;
  entered_at?: string | null;
}

export interface CmsAttendance {
  id: number;
  enrollment_id: number;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  recorded_by?: number | null;
  notes?: string | null;
}

export interface CmsEnrollment {
  id: number;
  student_id: number;
  subject_id: number;
  academic_year: string;
  semester: 'first' | 'second' | 'summer';
  enrollment_date: string;
  status: 'pending' | 'active' | 'dropped' | 'completed' | 'withdrawn';
  source: 'admin' | 'self';
  withdrawn_reason?: string | null;
  student?: CmsStudent;
  subject?: CmsSubject;
  grade?: CmsGrade | null;
  attendance?: CmsAttendance[];
}

export interface CmsSchedule {
  id: number;
  subject_id: number;
  teacher_id: number | null;
  level_id: number;
  day: 'saturday' | 'sunday' | 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';
  start_time: string;
  end_time: string;
  room?: string | null;
  type: 'lecture' | 'lab' | 'seminar';
  academic_year: string;
  semester: 'first' | 'second' | 'summer';
  subject?: CmsSubject;
  teacher?: CmsTeacher;
  level?: CmsLevel;
  levels?: CmsLevel[];
  facility?: CmsFacility | null;
}

export interface WorkbenchOverCapacityRow {
  level_year: number;
  level_section: string;
  subject: string;
  term: string;
  enrolled: number;
  capacity: number;
}

export interface WorkbenchDeadline {
  key: 'registration_ends_at' | 'add_drop_deadline' | 'grade_entry_deadline';
  date: string | null;
  days_remaining: number | null;
  passed: boolean;
}

export interface WorkbenchStudentRow {
  id: number;
  name: string;
  student_no: string;
  level: string | null;
}

export interface Workbench {
  applications_submitted: number;
  applications_under_review: number;
  pending_enrollments: number;
  pending_document_requests?: number;
  over_capacity_count: number;
  over_capacity: WorkbenchOverCapacityRow[];
  students_without_enrollment_count: number;
  students_without_enrollment: WorkbenchStudentRow[];
  term: { academic_year: string | null; semester: string | null };
  deadlines: WorkbenchDeadline[];
}

export interface StudentSearchResult {
  id: number;
  name: string;
  student_no: string;
  phone: string | null;
  status: string;
  level: { year: number; section: string; department: string | null } | null;
}

export interface WaFollowup {
  name: string;
  phone: string | null;
  message: string;
  link: string | null;
}
