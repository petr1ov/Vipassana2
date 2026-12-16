export type Lang = 'ru' | 'en';

export interface BilingualQuestion {
  id: string;
  region: string;
  category: string;
  question: string;
  answer: string;
  question_en: string;
  answer_en: string;
  source: string;
  approval: 'official' | 'needs_approval' | 'unanswered' | 'none';
  needs_organizer: boolean;
  updated: string;
}

export interface ScheduleEntry {
  date: string;
  date_en: string;
  type: string;
  type_en: string;
  for: string;
  for_en: string;
  isMain?: boolean;
}

export interface BilingualRegion {
  slug: string;
  name: string;
  name_en: string;
  active: boolean;
  community?: {
    vk?: string | null;
    telegram?: string | null;
    followers?: number;
  };
  courses?: {
    dates?: string | null;
    dates_en?: string | null;
    note?: string;
    note_en?: string;
    registration_url?: string;
    registration_note?: string;
    registration_note_en?: string;
    schedule?: ScheduleEntry[];
  };
  old_students?: {
    group_meditation?: {
      weekday: string;
      weekday_en: string;
      time: string;
      address: string;
      address_en: string;
      contact: string;
      contact_en: string;
      note: string;
      note_en: string;
    };
    one_day_courses?: boolean;
    children_anapana?: boolean;
  };
  organizer_contact?: {
    email?: string;
    note?: string;
    note_en?: string;
  };
  venue?: {
    name: string;
    name_en: string;
    location: string;
    location_en: string;
    distance: string;
    distance_en: string;
    note?: string;
    note_en?: string;
  };
  contacts?: {
    course_phone?: string;
    course_phone_note?: string;
    course_phone_note_en?: string;
    organizer_1?: string;
    organizer_1_en?: string;
    organizer_2?: string;
    organizer_2_en?: string;
    email?: string;
    email_note?: string;
    email_note_en?: string;
    note?: string;
    note_en?: string;
  };
  traditions?: {
    lineage: string;
    lineage_en: string;
    since: string;
    languages: string;
    languages_en: string;
  };
  world?: string;
  approval_status: string;
}

export interface RegionsPayload {
  regions: BilingualRegion[];
  _updated?: string;
}

export interface StatsPayload {
  totalQuestions: number;
  byCategory: Record<string, number>;
  byApproval: {
    official: number;
    needs_approval: number;
    none: number;
    unanswered?: number;
  };
  byRegion: Record<string, number>;
  recentUpdates: Array<{
    id: string;
    question: string;
    question_en?: string;
    date: string;
    approval: string;
  }>;
}

export interface SavedCourse {
  id: string;
  regionSlug: string;
  regionName: string;
  regionName_en: string;
  date: string;
  date_en: string;
  type: string;
  type_en: string;
  forWhom: string;
  forWhom_en: string;
}
