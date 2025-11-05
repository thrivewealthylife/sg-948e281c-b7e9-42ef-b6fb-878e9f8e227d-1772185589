/* eslint-disable @typescript-eslint/no-empty-object-type */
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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      admin_invitations: {
        Row: {
          accepted_at: string | null
          created_at: string | null
          email: string
          expires_at: string | null
          id: string
          invited_by: string
          role: string | null
          status: string | null
          token: string | null
        }
        Insert: {
          accepted_at?: string | null
          created_at?: string | null
          email: string
          expires_at?: string | null
          id?: string
          invited_by: string
          role?: string | null
          status?: string | null
          token?: string | null
        }
        Update: {
          accepted_at?: string | null
          created_at?: string | null
          email?: string
          expires_at?: string | null
          id?: string
          invited_by?: string
          role?: string | null
          status?: string | null
          token?: string | null
        }
        Relationships: []
      }
      affirmation_library: {
        Row: {
          category: string
          content: string
          created_at: string | null
          display_order: number | null
          id: string
          image_url: string | null
          is_active: boolean | null
          title: string
          updated_at: string | null
        }
        Insert: {
          category: string
          content: string
          created_at?: string | null
          display_order?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          title: string
          updated_at?: string | null
        }
        Update: {
          category?: string
          content?: string
          created_at?: string | null
          display_order?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      ai_coaching_history: {
        Row: {
          ai_response: string | null
          context_data: Json | null
          created_at: string | null
          id: string
          message_type: string
          session_id: string | null
          user_id: string
          user_message: string | null
        }
        Insert: {
          ai_response?: string | null
          context_data?: Json | null
          created_at?: string | null
          id?: string
          message_type: string
          session_id?: string | null
          user_id: string
          user_message?: string | null
        }
        Update: {
          ai_response?: string | null
          context_data?: Json | null
          created_at?: string | null
          id?: string
          message_type?: string
          session_id?: string | null
          user_id?: string
          user_message?: string | null
        }
        Relationships: []
      }
      ai_coaching_sessions: {
        Row: {
          ai_response: string | null
          created_at: string
          id: string
          session_date: string
          user_id: string
          user_message: string
        }
        Insert: {
          ai_response?: string | null
          created_at?: string
          id?: string
          session_date?: string
          user_id: string
          user_message: string
        }
        Update: {
          ai_response?: string | null
          created_at?: string
          id?: string
          session_date?: string
          user_id?: string
          user_message?: string
        }
        Relationships: []
      }
      collaborators: {
        Row: {
          email: string
          event_id: string
          id: string
          invited_at: string | null
          status: string
        }
        Insert: {
          email: string
          event_id: string
          id: string
          invited_at?: string | null
          status: string
        }
        Update: {
          email?: string
          event_id?: string
          id?: string
          invited_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "collaborators_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      coupon_redemptions: {
        Row: {
          coupon_id: string
          discount_amount: number
          event_id: string | null
          final_amount: number
          id: string
          original_amount: number
          redeemed_at: string
          user_id: string | null
        }
        Insert: {
          coupon_id: string
          discount_amount: number
          event_id?: string | null
          final_amount: number
          id?: string
          original_amount: number
          redeemed_at?: string
          user_id?: string | null
        }
        Update: {
          coupon_id?: string
          discount_amount?: number
          event_id?: string | null
          final_amount?: number
          id?: string
          original_amount?: number
          redeemed_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coupon_redemptions_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          code: string
          created_at: string
          discount_type: string
          discount_value: number
          expires_at: string | null
          id: string
          is_active: boolean
          max_uses: number | null
          updated_at: string
          used_count: number
        }
        Insert: {
          code: string
          created_at?: string
          discount_type: string
          discount_value: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number | null
          updated_at?: string
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          discount_type?: string
          discount_value?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number | null
          updated_at?: string
          used_count?: number
        }
        Relationships: []
      }
      crm_sync_log: {
        Row: {
          created_at: string | null
          error_message: string | null
          id: string
          status: string
          sync_data: Json
          sync_type: string
          synced_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          error_message?: string | null
          id?: string
          status?: string
          sync_data: Json
          sync_type: string
          synced_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          error_message?: string | null
          id?: string
          status?: string
          sync_data?: Json
          sync_type?: string
          synced_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      daily_sessions: {
        Row: {
          completed: boolean | null
          created_at: string | null
          duration_minutes: number | null
          id: string
          mood_after: string | null
          mood_before: string | null
          notes: string | null
          pillar_id: string
          session_date: string
          session_type: string
          user_id: string
        }
        Insert: {
          completed?: boolean | null
          created_at?: string | null
          duration_minutes?: number | null
          id?: string
          mood_after?: string | null
          mood_before?: string | null
          notes?: string | null
          pillar_id: string
          session_date?: string
          session_type: string
          user_id: string
        }
        Update: {
          completed?: boolean | null
          created_at?: string | null
          duration_minutes?: number | null
          id?: string
          mood_after?: string | null
          mood_before?: string | null
          notes?: string | null
          pillar_id?: string
          session_date?: string
          session_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_sessions_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          cover_image: string | null
          created_at: string | null
          delivery_date: string
          id: string
          occasion: string
          recipient_names: string
          selected_prompts: string[] | null
          status: string
          title: string | null
          user_id: string | null
          years_count: string | null
        }
        Insert: {
          cover_image?: string | null
          created_at?: string | null
          delivery_date: string
          id: string
          occasion: string
          recipient_names: string
          selected_prompts?: string[] | null
          status?: string
          title?: string | null
          user_id?: string | null
          years_count?: string | null
        }
        Update: {
          cover_image?: string | null
          created_at?: string | null
          delivery_date?: string
          id?: string
          occasion?: string
          recipient_names?: string
          selected_prompts?: string[] | null
          status?: string
          title?: string | null
          user_id?: string | null
          years_count?: string | null
        }
        Relationships: []
      }
      gratitude_library: {
        Row: {
          category: string
          created_at: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          prompt: string
          updated_at: string | null
        }
        Insert: {
          category: string
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          prompt: string
          updated_at?: string | null
        }
        Update: {
          category?: string
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          prompt?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      journal_entries: {
        Row: {
          content: string
          created_at: string | null
          date: string
          id: string
          mood: string | null
          user_id: string | null
        }
        Insert: {
          content: string
          created_at?: string | null
          date: string
          id?: string
          mood?: string | null
          user_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string | null
          date?: string
          id?: string
          mood?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      media_items: {
        Row: {
          created_at: string | null
          display_order: number
          event_id: string
          id: string
          name: string
          size: number
          storage_path: string
          text_content: string | null
          text_style: Json | null
          type: string
          uploaded_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          display_order?: number
          event_id: string
          id: string
          name: string
          size: number
          storage_path: string
          text_content?: string | null
          text_style?: Json | null
          type: string
          uploaded_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          display_order?: number
          event_id?: string
          id?: string
          name?: string
          size?: number
          storage_path?: string
          text_content?: string | null
          text_style?: Json | null
          type?: string
          uploaded_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "media_items_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      meditation_library: {
        Row: {
          audio_url: string | null
          category: string
          created_at: string | null
          description: string | null
          display_order: number | null
          duration: string
          id: string
          image_url: string | null
          is_active: boolean | null
          title: string
          updated_at: string | null
        }
        Insert: {
          audio_url?: string | null
          category: string
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          duration: string
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          title: string
          updated_at?: string | null
        }
        Update: {
          audio_url?: string | null
          category?: string
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          duration?: string
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      pillars: {
        Row: {
          created_at: string | null
          description: string
          icon: string | null
          id: string
          name: string
          order_index: number
          slug: string
          total_levels: number
        }
        Insert: {
          created_at?: string | null
          description: string
          icon?: string | null
          id?: string
          name: string
          order_index: number
          slug: string
          total_levels?: number
        }
        Update: {
          created_at?: string | null
          description?: string
          icon?: string | null
          id?: string
          name?: string
          order_index?: number
          slug?: string
          total_levels?: number
        }
        Relationships: []
      }
      pricing_config: {
        Row: {
          base_price: number
          currency: string
          id: number
          last_updated: string
          stripe_connected: boolean
        }
        Insert: {
          base_price?: number
          currency?: string
          id?: number
          last_updated?: string
          stripe_connected?: boolean
        }
        Update: {
          base_price?: number
          currency?: string
          id?: number
          last_updated?: string
          stripe_connected?: boolean
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          birthday: string | null
          created_at: string | null
          crm_lead_id: string | null
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          plan: string | null
          role: string | null
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          birthday?: string | null
          created_at?: string | null
          crm_lead_id?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          plan?: string | null
          role?: string | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          birthday?: string | null
          created_at?: string | null
          crm_lead_id?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          plan?: string | null
          role?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      quick_fix_library: {
        Row: {
          category: string
          color_gradient: string | null
          content_data: Json | null
          content_type: string | null
          created_at: string | null
          description: string
          display_order: number | null
          duration: string
          icon_name: string | null
          id: string
          is_active: boolean | null
          title: string
          updated_at: string | null
        }
        Insert: {
          category: string
          color_gradient?: string | null
          content_data?: Json | null
          content_type?: string | null
          created_at?: string | null
          description: string
          display_order?: number | null
          duration: string
          icon_name?: string | null
          id?: string
          is_active?: boolean | null
          title: string
          updated_at?: string | null
        }
        Update: {
          category?: string
          color_gradient?: string | null
          content_data?: Json | null
          content_type?: string | null
          created_at?: string | null
          description?: string
          display_order?: number | null
          duration?: string
          icon_name?: string | null
          id?: string
          is_active?: boolean | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      site_customization: {
        Row: {
          created_at: string | null
          id: string
          primary_button_bg: string | null
          primary_button_hover_bg: string | null
          primary_button_hover_text: string | null
          primary_button_text: string | null
          primary_color: string | null
          secondary_button_bg: string | null
          secondary_button_hover_bg: string | null
          secondary_button_hover_text: string | null
          secondary_button_text: string | null
          secondary_color: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          primary_button_bg?: string | null
          primary_button_hover_bg?: string | null
          primary_button_hover_text?: string | null
          primary_button_text?: string | null
          primary_color?: string | null
          secondary_button_bg?: string | null
          secondary_button_hover_bg?: string | null
          secondary_button_hover_text?: string | null
          secondary_button_text?: string | null
          secondary_color?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          primary_button_bg?: string | null
          primary_button_hover_bg?: string | null
          primary_button_hover_text?: string | null
          primary_button_text?: string | null
          primary_color?: string | null
          secondary_button_bg?: string | null
          secondary_button_hover_bg?: string | null
          secondary_button_hover_text?: string | null
          secondary_button_text?: string | null
          secondary_color?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      stripe_config: {
        Row: {
          created_at: string | null
          id: string
          is_test_mode: boolean | null
          publishable_key: string | null
          secret_key: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_test_mode?: boolean | null
          publishable_key?: string | null
          secret_key?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_test_mode?: boolean | null
          publishable_key?: string | null
          secret_key?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_goals: {
        Row: {
          coaching_tone: string
          created_at: string | null
          engagement_frequency: string
          goals: string[] | null
          id: string
          primary_focus_pillar_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          coaching_tone?: string
          created_at?: string | null
          engagement_frequency?: string
          goals?: string[] | null
          id?: string
          primary_focus_pillar_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          coaching_tone?: string
          created_at?: string | null
          engagement_frequency?: string
          goals?: string[] | null
          id?: string
          primary_focus_pillar_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_goals_primary_focus_pillar_id_fkey"
            columns: ["primary_focus_pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          created_at: string | null
          default_theme: Json | null
          id: string
          notification_settings: Json | null
          saved_events: Json | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          default_theme?: Json | null
          id?: string
          notification_settings?: Json | null
          saved_events?: Json | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          default_theme?: Json | null
          id?: string
          notification_settings?: Json | null
          saved_events?: Json | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_progress: {
        Row: {
          created_at: string | null
          current_level: number | null
          id: string
          last_session_date: string | null
          longest_streak: number | null
          milestones_achieved: string[] | null
          pillar_id: string
          streak_count: number | null
          total_sessions_completed: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          current_level?: number | null
          id?: string
          last_session_date?: string | null
          longest_streak?: number | null
          milestones_achieved?: string[] | null
          pillar_id: string
          streak_count?: number | null
          total_sessions_completed?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          current_level?: number | null
          id?: string
          last_session_date?: string | null
          longest_streak?: number | null
          milestones_achieved?: string[] | null
          pillar_id?: string
          streak_count?: number | null
          total_sessions_completed?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_progress_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      vision_board_images: {
        Row: {
          caption: string | null
          created_at: string | null
          description: string | null
          id: string
          image_source: string | null
          image_url: string
          order_index: number
          section_id: string
        }
        Insert: {
          caption?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          image_source?: string | null
          image_url: string
          order_index?: number
          section_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          image_source?: string | null
          image_url?: string
          order_index?: number
          section_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vision_board_images_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "vision_board_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      vision_board_items: {
        Row: {
          content: string
          created_at: string | null
          id: string
          position: Json | null
          type: string
          user_id: string | null
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          position?: Json | null
          type: string
          user_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          position?: Json | null
          type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      vision_board_sections: {
        Row: {
          category: string | null
          created_at: string | null
          id: string
          order_index: number
          title: string
          vision_board_id: string
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          id?: string
          order_index?: number
          title: string
          vision_board_id: string
        }
        Update: {
          category?: string | null
          created_at?: string | null
          id?: string
          order_index?: number
          title?: string
          vision_board_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vision_board_sections_vision_board_id_fkey"
            columns: ["vision_board_id"]
            isOneToOne: false
            referencedRelation: "vision_boards"
            referencedColumns: ["id"]
          },
        ]
      }
      vision_boards: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          title: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          title?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      visualization_library: {
        Row: {
          category: string
          color_gradient: string | null
          created_at: string | null
          description: string
          display_order: number | null
          duration: string
          icon_name: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          title: string
          updated_at: string | null
          video_url: string | null
        }
        Insert: {
          category: string
          color_gradient?: string | null
          created_at?: string | null
          description: string
          display_order?: number | null
          duration: string
          icon_name?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          title: string
          updated_at?: string | null
          video_url?: string | null
        }
        Update: {
          category?: string
          color_gradient?: string | null
          created_at?: string | null
          description?: string
          display_order?: number | null
          duration?: string
          icon_name?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          title?: string
          updated_at?: string | null
          video_url?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
