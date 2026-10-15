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
      notifications: {
        Row: {
          body: string | null
          created_at: string
          dedupe_key: string | null
          id: string
          kind: string
          link: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          dedupe_key?: string | null
          id?: string
          kind?: string
          link?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          dedupe_key?: string | null
          id?: string
          kind?: string
          link?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      payment_submissions: {
        Row: {
          amount: number
          created_at: string
          id: string
          method: string
          plan: Database["public"]["Enums"]["sub_plan"]
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          screenshot_path: string | null
          sender_name: string
          sender_number: string
          status: Database["public"]["Enums"]["payment_status"]
          transaction_id: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          method: string
          plan: Database["public"]["Enums"]["sub_plan"]
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          screenshot_path?: string | null
          sender_name: string
          sender_number: string
          status?: Database["public"]["Enums"]["payment_status"]
          transaction_id: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          method?: string
          plan?: Database["public"]["Enums"]["sub_plan"]
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          screenshot_path?: string | null
          sender_name?: string
          sender_number?: string
          status?: Database["public"]["Enums"]["payment_status"]
          transaction_id?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          exam_target: string | null
          full_name: string | null
          id: string
          level: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          exam_target?: string | null
          full_name?: string | null
          id: string
          level?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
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
      subscriptions: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          plan: Database["public"]["Enums"]["sub_plan"]
          starts_at: string
          status: Database["public"]["Enums"]["sub_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          plan: Database["public"]["Enums"]["sub_plan"]
          starts_at?: string
          status?: Database["public"]["Enums"]["sub_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          plan?: Database["public"]["Enums"]["sub_plan"]
          starts_at?: string
          status?: Database["public"]["Enums"]["sub_status"]
          updated_at?: string
          user_id?: string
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
      materials_shared: {
        Row: {
          created_at: string | null
          description: string | null
          file_path: string | null
          file_url: string | null
          id: string | null
          subject: string | null
          title: string | null
          type: string | null
          uploader_id: string | null
          verification_confidence: number | null
          verification_note: string | null
          verification_status: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          file_path?: string | null
          file_url?: string | null
          id?: string | null
          subject?: string | null
          title?: string | null
          type?: string | null
          uploader_id?: string | null
          verification_confidence?: number | null
          verification_note?: string | null
          verification_status?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          file_path?: string | null
          file_url?: string | null
          id?: string | null
          subject?: string | null
          title?: string | null
          type?: string | null
          uploader_id?: string | null
          verification_confidence?: number | null
          verification_note?: string | null
          verification_status?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      find_material_by_hash: {
        Args: { _hash: string }
        Returns: {
          id: string
          is_mine: boolean
          title: string
        }[]
      }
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
      has_active_pro: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "student" | "admin"
      payment_status: "pending" | "approved" | "rejected"
      sub_plan: "monthly" | "yearly"
      sub_status: "active" | "expired" | "cancelled"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["student", "admin"],
      payment_status: ["pending", "approved", "rejected"],
      sub_plan: ["monthly", "yearly"],
      sub_status: ["active", "expired", "cancelled"],
    },
  },
} as const
