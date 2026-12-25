export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ExamCategory = "ssc" | "banking" | "railway";
export type UserRole = "student" | "admin";
export type AttemptStatus = "in_progress" | "submitted";
export type Language = "en" | "hi";

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          full_name: string;
          role: UserRole;
          preferred_language: Language;
          notifications_seen_at: string;
          created_at: string;
        };
        Insert: {
          id: string;
          username: string;
          full_name?: string;
          role?: UserRole;
          preferred_language?: Language;
          notifications_seen_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          full_name?: string;
          role?: UserRole;
          preferred_language?: Language;
          notifications_seen_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      exams: {
        Row: {
          id: string;
          category: ExamCategory;
          title_en: string;
          title_hi: string;
          details_en: string;
          details_hi: string;
          application_start: string | null;
          application_end: string | null;
          exam_date: string | null;
          official_url: string | null;
          is_published: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          category: ExamCategory;
          title_en: string;
          title_hi: string;
          details_en?: string;
          details_hi?: string;
          application_start?: string | null;
          application_end?: string | null;
          exam_date?: string | null;
          official_url?: string | null;
          is_published?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          category?: ExamCategory;
          title_en?: string;
          title_hi?: string;
          details_en?: string;
          details_hi?: string;
          application_start?: string | null;
          application_end?: string | null;
          exam_date?: string | null;
          official_url?: string | null;
          is_published?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          category: ExamCategory | null;
          exam_id: string | null;
          title_en: string;
          title_hi: string;
          body_en: string;
          body_hi: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          category?: ExamCategory | null;
          exam_id?: string | null;
          title_en: string;
          title_hi: string;
          body_en?: string;
          body_hi?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          category?: ExamCategory | null;
          exam_id?: string | null;
          title_en?: string;
          title_hi?: string;
          body_en?: string;
          body_hi?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_exam_id_fkey";
            columns: ["exam_id"];
            isOneToOne: false;
            referencedRelation: "exams";
            referencedColumns: ["id"];
          },
        ];
      };
      notes: {
        Row: {
          id: string;
          category: ExamCategory;
          subject: string;
          title_en: string;
          title_hi: string;
          file_path_en: string | null;
          file_path_hi: string | null;
          is_published: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          category: ExamCategory;
          subject: string;
          title_en: string;
          title_hi: string;
          file_path_en?: string | null;
          file_path_hi?: string | null;
          is_published?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          category?: ExamCategory;
          subject?: string;
          title_en?: string;
          title_hi?: string;
          file_path_en?: string | null;
          file_path_hi?: string | null;
          is_published?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      tests: {
        Row: {
          id: string;
          category: ExamCategory;
          title_en: string;
          title_hi: string;
          duration_minutes: number;
          marks_per_question: number;
          negative_marks: number;
          question_count: number;
          is_published: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          category: ExamCategory;
          title_en: string;
          title_hi: string;
          duration_minutes: number;
          marks_per_question?: number;
          negative_marks?: number;
          question_count?: number;
          is_published?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          category?: ExamCategory;
          title_en?: string;
          title_hi?: string;
          duration_minutes?: number;
          marks_per_question?: number;
          negative_marks?: number;
          question_count?: number;
          is_published?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      questions: {
        Row: {
          id: string;
          test_id: string;
          position: number;
          section: string;
          question_en: string;
          question_hi: string;
          option_a_en: string;
          option_a_hi: string;
          option_b_en: string;
          option_b_hi: string;
          option_c_en: string;
          option_c_hi: string;
          option_d_en: string;
          option_d_hi: string;
          image_path: string | null;
        };
        Insert: {
          id?: string;
          test_id: string;
          position: number;
          section?: string;
          question_en: string;
          question_hi: string;
          option_a_en: string;
          option_a_hi: string;
          option_b_en: string;
          option_b_hi: string;
          option_c_en: string;
          option_c_hi: string;
          option_d_en: string;
          option_d_hi: string;
          image_path?: string | null;
        };
        Update: {
          id?: string;
          test_id?: string;
          position?: number;
          section?: string;
          question_en?: string;
          question_hi?: string;
          option_a_en?: string;
          option_a_hi?: string;
          option_b_en?: string;
          option_b_hi?: string;
          option_c_en?: string;
          option_c_hi?: string;
          option_d_en?: string;
          option_d_hi?: string;
          image_path?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "questions_test_id_fkey";
            columns: ["test_id"];
            isOneToOne: false;
            referencedRelation: "tests";
            referencedColumns: ["id"];
          },
        ];
      };
      answer_keys: {
        Row: {
          question_id: string;
          correct_option: "A" | "B" | "C" | "D";
          explanation_en: string;
          explanation_hi: string;
        };
        Insert: {
          question_id: string;
          correct_option: "A" | "B" | "C" | "D";
          explanation_en?: string;
          explanation_hi?: string;
        };
        Update: {
          question_id?: string;
          correct_option?: "A" | "B" | "C" | "D";
          explanation_en?: string;
          explanation_hi?: string;
        };
        Relationships: [
          {
            foreignKeyName: "answer_keys_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: true;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
        ];
      };
      attempts: {
        Row: {
          id: string;
          user_id: string;
          test_id: string;
          status: AttemptStatus;
          answers: Record<string, "A" | "B" | "C" | "D">;
          started_at: string;
          expires_at: string;
          submitted_at: string | null;
          correct_count: number | null;
          wrong_count: number | null;
          skipped_count: number | null;
          score: number | null;
          max_score: number | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          test_id: string;
          status?: AttemptStatus;
          answers?: Record<string, "A" | "B" | "C" | "D">;
          started_at?: string;
          expires_at: string;
          submitted_at?: string | null;
          correct_count?: number | null;
          wrong_count?: number | null;
          skipped_count?: number | null;
          score?: number | null;
          max_score?: number | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          test_id?: string;
          status?: AttemptStatus;
          answers?: Record<string, "A" | "B" | "C" | "D">;
          started_at?: string;
          expires_at?: string;
          submitted_at?: string | null;
          correct_count?: number | null;
          wrong_count?: number | null;
          skipped_count?: number | null;
          score?: number | null;
          max_score?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "attempts_test_id_fkey";
            columns: ["test_id"];
            isOneToOne: false;
            referencedRelation: "tests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attempts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      finalize_expired_attempts: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      save_answers: {
        Args: {
          p_attempt_id: string;
          p_answers: Json;
        };
        Returns: boolean;
      };
      save_questions: {
        Args: {
          p_test_id: string;
          p_questions: Json;
        };
        Returns: number;
      };
      start_attempt: {
        Args: {
          p_test_id: string;
        };
        Returns: Database["public"]["Tables"]["attempts"]["Row"];
      };
      submit_attempt: {
        Args: {
          p_attempt_id: string;
          p_answers: Json;
        };
        Returns: Database["public"]["Tables"]["attempts"]["Row"];
      };
    };
    Enums: {
      attempt_status: AttemptStatus;
      exam_category: ExamCategory;
      user_role: UserRole;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
