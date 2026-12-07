export type LeadStatus = "new" | "contacted" | "interested" | "follow_up" | "registered" | "lost";

export interface User {
  id: string;
  full_name: string;
  email: string;
}

export interface Institute {
  institute_id: string;
  name: string;
  slug: string;
  role: "owner" | "admin" | "staff";
}

export interface Lead {
  id: string;
  institute_id: string;
  course_id: string | null;
  assigned_to_id: string | null;
  full_name: string;
  email: string | null;
  phone: string | null;
  source: string | null;
  status: LeadStatus;
  notes: string | null;
  lost_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: string;
  institute_id: string;
  name: string;
  description: string | null;
  duration: string | null;
  fee_amount: number | null;
  fee_currency: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FollowUp {
  id: string;
  institute_id: string;
  lead_id: string;
  assigned_to_id: string;
  title: string;
  description: string | null;
  due_at: string;
  is_completed: boolean;
  completed_at: string | null;
  created_at: string;
}

export interface Member {
  user_id: string;
  full_name: string;
  email: string;
  role: "owner" | "admin" | "staff";
  joined_at: string;
}

export interface DashboardSummary {
  total_leads: number;
  new_leads: number;
  active_leads: number;
  registered_leads: number;
  lost_leads: number;
  overdue_followups: number;
  upcoming_followups: number;
  conversion_rate: number;
}

export interface LeadSource {
  source: string;
  count: number;
}

export interface CourseDemand {
  course: string;
  inquiries: number;
}

export interface Notification {
  id: string;
  institute_id: string;
  user_id: string;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}
