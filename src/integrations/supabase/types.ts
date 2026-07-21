export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      calendar_events: {
        Row: {
          created_at: string
          description: string | null
          ends_at: string | null
          id: string
          kind: string
          starts_at: string
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          ends_at?: string | null
          id?: string
          kind?: string
          starts_at: string
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          ends_at?: string | null
          id?: string
          kind?: string
          starts_at?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      course_lessons: {
        Row: {
          content: string | null
          created_at: string
          id: string
          module_id: string
          position: number
          title: string
          video_url: string | null
        }
        Insert: {
          content?: string | null
          created_at?: string
          id?: string
          module_id: string
          position?: number
          title: string
          video_url?: string | null
        }
        Update: {
          content?: string | null
          created_at?: string
          id?: string
          module_id?: string
          position?: number
          title?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      course_modules: {
        Row: {
          course_id: string
          created_at: string
          id: string
          position: number
          title: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          position?: number
          title: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          position?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_modules_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          cover_url: string | null
          created_at: string
          description: string | null
          exam: string | null
          id: string
          level: string | null
          ownership_confirmation_text: string | null
          ownership_confirmed: boolean
          ownership_confirmed_at: string | null
          published: boolean
          subject: string | null
          teacher_id: string
          title: string
          updated_at: string
        }
        Insert: {
          cover_url?: string | null
          created_at?: string
          description?: string | null
          exam?: string | null
          id?: string
          level?: string | null
          ownership_confirmation_text?: string | null
          ownership_confirmed?: boolean
          ownership_confirmed_at?: string | null
          published?: boolean
          subject?: string | null
          teacher_id: string
          title: string
          updated_at?: string
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          description?: string | null
          exam?: string | null
          id?: string
          level?: string | null
          ownership_confirmation_text?: string | null
          ownership_confirmed?: boolean
          ownership_confirmed_at?: string | null
          published?: boolean
          subject?: string | null
          teacher_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      enrollments: {
        Row: {
          course_id: string
          created_at: string
          id: string
          progress: number
          student_id: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          progress?: number
          student_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          progress?: number
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      lecture_audit_log: {
        Row: {
          action: string
          created_at: string
          id: string
          is_live: boolean | null
          lecture_id: string | null
          meeting_url: string | null
          outcome: string
          reason: string | null
          recording_url: string | null
          scheduled_at: string | null
          subject: string | null
          teacher_id: string
          title: string | null
        }
        Insert: {
          action: string
          created_at?: string
          id?: string
          is_live?: boolean | null
          lecture_id?: string | null
          meeting_url?: string | null
          outcome: string
          reason?: string | null
          recording_url?: string | null
          scheduled_at?: string | null
          subject?: string | null
          teacher_id: string
          title?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          is_live?: boolean | null
          lecture_id?: string | null
          meeting_url?: string | null
          outcome?: string
          reason?: string | null
          recording_url?: string | null
          scheduled_at?: string | null
          subject?: string | null
          teacher_id?: string
          title?: string | null
        }
        Relationships: []
      }
      lectures: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_live: boolean
          meeting_url: string | null
          ownership_confirmation_text: string | null
          ownership_confirmed: boolean
          ownership_confirmed_at: string | null
          recording_url: string | null
          scheduled_at: string | null
          subject: string | null
          teacher_id: string
          title: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_live?: boolean
          meeting_url?: string | null
          ownership_confirmation_text?: string | null
          ownership_confirmed?: boolean
          ownership_confirmed_at?: string | null
          recording_url?: string | null
          scheduled_at?: string | null
          subject?: string | null
          teacher_id: string
          title: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_live?: boolean
          meeting_url?: string | null
          ownership_confirmation_text?: string | null
          ownership_confirmed?: boolean
          ownership_confirmed_at?: string | null
          recording_url?: string | null
          scheduled_at?: string | null
          subject?: string | null
          teacher_id?: string
          title?: string
        }
        Relationships: []
      }
      materials: {
        Row: {
          created_at: string
          description: string | null
          file_hash: string | null
          file_path: string | null
          file_url: string | null
          id: string
          ownership_confirmation_text: string | null
          ownership_confirmed: boolean
          ownership_confirmed_at: string | null
          subject: string | null
          title: string
          type: string
          uploader_id: string
          verification_confidence: number | null
          verification_note: string | null
          verification_status: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          file_hash?: string | null
          file_path?: string | null
          file_url?: string | null
          id?: string
          ownership_confirmation_text?: string | null
          ownership_confirmed?: boolean
          ownership_confirmed_at?: string | null
          subject?: string | null
          title: string
          type: string
          uploader_id: string
          verification_confidence?: number | null
          verification_note?: string | null
          verification_status?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          file_hash?: string | null
          file_path?: string | null
          file_url?: string | null
          id?: string
          ownership_confirmation_text?: string | null
          ownership_confirmed?: boolean
          ownership_confirmed_at?: string | null
          subject?: string | null
          title?: string
          type?: string
          uploader_id?: string
          verification_confidence?: number | null
          verification_note?: string | null
          verification_status?: string
        }
        Relationships: []
      }
      mentorship_message_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          message_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mentorship_message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "mentorship_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      mentorship_messages: {
        Row: {
          attachment_name: string | null
          attachment_path: string | null
          attachment_size: number | null
          attachment_type: string | null
          body: string
          created_at: string
          deleted_at: string | null
          edited_at: string | null
          id: string
          mentorship_id: string
          read_at: string | null
          sender_id: string
        }
        Insert: {
          attachment_name?: string | null
          attachment_path?: string | null
          attachment_size?: number | null
          attachment_type?: string | null
          body: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          mentorship_id: string
          read_at?: string | null
          sender_id: string
        }
        Update: {
          attachment_name?: string | null
          attachment_path?: string | null
          attachment_size?: number | null
          attachment_type?: string | null
          body?: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          mentorship_id?: string
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mentorship_messages_mentorship_id_fkey"
            columns: ["mentorship_id"]
            isOneToOne: false
            referencedRelation: "mentorships"
            referencedColumns: ["id"]
          },
        ]
      }
      mentorships: {
        Row: {
          created_at: string
          id: string
          status: string
          student_id: string
          teacher_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          status?: string
          student_id: string
          teacher_id: string
        }
        Update: {
          created_at?: string
          id?: string
          status?: string
          student_id?: string
          teacher_id?: string
        }
        Relationships: []
      }
      mock_tests: {
        Row: {
          created_at: string
          difficulty: string
          id: string
          questions: Json
          student_id: string
          subject: string
          topic: string | null
        }
        Insert: {
          created_at?: string
          difficulty?: string
          id?: string
          questions: Json
          student_id: string
          subject: string
          topic?: string | null
        }
        Update: {
          created_at?: string
          difficulty?: string
          id?: string
          questions?: Json
          student_id?: string
          subject?: string
          topic?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          cnic: string | null
          cnic_dob: string | null
          created_at: string
          cv_confidence: number | null
          cv_note: string | null
          cv_path: string | null
          cv_status: string
          cv_submitted_at: string | null
          exam_target: string | null
          full_name: string | null
          id: string
          level: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          cnic?: string | null
          cnic_dob?: string | null
          created_at?: string
          cv_confidence?: number | null
          cv_note?: string | null
          cv_path?: string | null
          cv_status?: string
          cv_submitted_at?: string | null
          exam_target?: string | null
          full_name?: string | null
          id: string
          level?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          cnic?: string | null
          cnic_dob?: string | null
          created_at?: string
          cv_confidence?: number | null
          cv_note?: string | null
          cv_path?: string | null
          cv_status?: string
          cv_submitted_at?: string | null
          exam_target?: string | null
          full_name?: string | null
          id?: string
          level?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      quiz_scores: {
        Row: {
          accuracy: number
          best_streak: number
          correct_count: number
          created_at: string
          difficulty: string
          id: string
          score: number
          subject: string
          total_questions: number
          user_id: string
        }
        Insert: {
          accuracy?: number
          best_streak?: number
          correct_count: number
          created_at?: string
          difficulty: string
          id?: string
          score: number
          subject: string
          total_questions: number
          user_id: string
        }
        Update: {
          accuracy?: number
          best_streak?: number
          correct_count?: number
          created_at?: string
          difficulty?: string
          id?: string
          score?: number
          subject?: string
          total_questions?: number
          user_id?: string
        }
        Relationships: []
      }
      study_plans: {
        Row: {
          generated_at: string
          id: string
          plan: Json
          student_id: string
        }
        Insert: {
          generated_at?: string
          id?: string
          plan: Json
          student_id: string
        }
        Update: {
          generated_at?: string
          id?: string
          plan?: Json
          student_id?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          created_at: string
          done: boolean
          due_at: string | null
          id: string
          plan_day_index: number | null
          plan_generated_at: string | null
          source: string
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          done?: boolean
          due_at?: string | null
          id?: string
          plan_day_index?: number | null
          plan_generated_at?: string | null
          source?: string
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          done?: boolean
          due_at?: string | null
          id?: string
          plan_day_index?: number | null
          plan_generated_at?: string | null
          source?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      test_attempts: {
        Row: {
          analysis: Json | null
          answers: Json
          id: string
          score: number | null
          student_id: string
          submitted_at: string
          test_id: string
        }
        Insert: {
          analysis?: Json | null
          answers?: Json
          id?: string
          score?: number | null
          student_id: string
          submitted_at?: string
          test_id: string
        }
        Update: {
          analysis?: Json | null
          answers?: Json
          id?: string
          score?: number | null
          student_id?: string
          submitted_at?: string
          test_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "test_attempts_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "mock_tests"
            referencedColumns: ["id"]
          },
        ]
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          id: string
        }
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          id?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      user_reports: {
        Row: {
          category: string | null
          created_at: string
          details: string | null
          evidence_urls: string[]
          id: string
          mentorship_id: string | null
          reason: string
          reported_id: string | null
          reporter_id: string
          status: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          details?: string | null
          evidence_urls?: string[]
          id?: string
          mentorship_id?: string | null
          reason: string
          reported_id?: string | null
          reporter_id: string
          status?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          details?: string | null
          evidence_urls?: string[]
          id?: string
          mentorship_id?: string | null
          reason?: string
          reported_id?: string | null
          reporter_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_reports_mentorship_id_fkey"
            columns: ["mentorship_id"]
            isOneToOne: false
            referencedRelation: "mentorships"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_activity_dates: {
        Args: { p_days?: number }
        Returns: {
          activity_date: string
        }[]
      }
      get_leaderboard: {
        Args: { p_limit?: number; p_period?: string }
        Returns: {
          attempts: number
          avatar_url: string
          avg_score: number
          best_score: number
          full_name: string
          student_id: string
        }[]
      }
      get_my_teacher_details: {
        Args: never
        Returns: {
          cnic: string
          cnic_dob: string
          cv_note: string
          cv_status: string
        }[]
      }
      get_quiz_leaderboard: {
        Args: { p_limit?: number; p_period?: string }
        Returns: {
          avatar_url: string
          avg_score: number
          best_score: number
          best_streak: number
          full_name: string
          plays: number
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "student" | "teacher" | "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["student", "teacher", "admin"],
    },
  },
} as const
