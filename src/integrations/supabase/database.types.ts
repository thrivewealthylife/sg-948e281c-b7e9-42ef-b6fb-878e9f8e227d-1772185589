 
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
      activity_logs: {
        Row: {
          action_type: string
          created_at: string | null
          description: string
          event_id: string
          id: string
          metadata: Json | null
          user_id: string | null
        }
        Insert: {
          action_type: string
          created_at?: string | null
          description: string
          event_id: string
          id?: string
          metadata?: Json | null
          user_id?: string | null
        }
        Update: {
          action_type?: string
          created_at?: string | null
          description?: string
          event_id?: string
          id?: string
          metadata?: Json | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_logs_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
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
      affirmation_favorites: {
        Row: {
          affirmation_id: string
          created_at: string | null
          id: string
          user_id: string
        }
        Insert: {
          affirmation_id: string
          created_at?: string | null
          id?: string
          user_id: string
        }
        Update: {
          affirmation_id?: string
          created_at?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "affirmation_favorites_affirmation_id_fkey"
            columns: ["affirmation_id"]
            isOneToOne: false
            referencedRelation: "affirmation_library"
            referencedColumns: ["id"]
          },
        ]
      }
      affirmation_library: {
        Row: {
          audio_url: string | null
          category: string
          content: string
          created_at: string | null
          display_order: number | null
          has_audio: boolean | null
          id: string
          image_url: string | null
          is_active: boolean | null
          lesson_id: string | null
          module_number: number | null
          pillar_id: string | null
          prerequisites: Json | null
          program_day: number | null
          program_id: string | null
          program_week: number | null
          sequence_order: number | null
          title: string
          updated_at: string | null
        }
        Insert: {
          audio_url?: string | null
          category: string
          content: string
          created_at?: string | null
          display_order?: number | null
          has_audio?: boolean | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          lesson_id?: string | null
          module_number?: number | null
          pillar_id?: string | null
          prerequisites?: Json | null
          program_day?: number | null
          program_id?: string | null
          program_week?: number | null
          sequence_order?: number | null
          title: string
          updated_at?: string | null
        }
        Update: {
          audio_url?: string | null
          category?: string
          content?: string
          created_at?: string | null
          display_order?: number | null
          has_audio?: boolean | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          lesson_id?: string | null
          module_number?: number | null
          pillar_id?: string | null
          prerequisites?: Json | null
          program_day?: number | null
          program_id?: string | null
          program_week?: number | null
          sequence_order?: number | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "affirmation_library_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "affirmation_library_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      affirmation_reviews: {
        Row: {
          affirmation_category: string
          created_at: string | null
          id: string
          rating: number
          review_text: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          affirmation_category: string
          created_at?: string | null
          id?: string
          rating: number
          review_text?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          affirmation_category?: string
          created_at?: string | null
          id?: string
          rating?: number
          review_text?: string | null
          updated_at?: string | null
          user_id?: string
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
          metadata: Json | null
          session_date: string
          user_id: string
          user_message: string
        }
        Insert: {
          ai_response?: string | null
          created_at?: string
          id?: string
          metadata?: Json | null
          session_date?: string
          user_id: string
          user_message: string
        }
        Update: {
          ai_response?: string | null
          created_at?: string
          id?: string
          metadata?: Json | null
          session_date?: string
          user_id?: string
          user_message?: string
        }
        Relationships: []
      }
      background_jobs: {
        Row: {
          completed_at: string | null
          created_at: string | null
          error_message: string | null
          id: string
          job_type: string
          max_retries: number | null
          payload: Json
          result: Json | null
          retry_count: number | null
          started_at: string | null
          status: string
          updated_at: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          job_type: string
          max_retries?: number | null
          payload?: Json
          result?: Json | null
          retry_count?: number | null
          started_at?: string | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          job_type?: string
          max_retries?: number | null
          payload?: Json
          result?: Json | null
          retry_count?: number | null
          started_at?: string | null
          status?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      cart_items: {
        Row: {
          created_at: string | null
          id: string
          price_at_add: number
          product_id: string | null
          quantity: number
          user_id: string
          variation_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          price_at_add: number
          product_id?: string | null
          quantity?: number
          user_id: string
          variation_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          price_at_add?: number
          product_id?: string | null
          quantity?: number
          user_id?: string
          variation_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_variation_id_fkey"
            columns: ["variation_id"]
            isOneToOne: false
            referencedRelation: "product_variations"
            referencedColumns: ["id"]
          },
        ]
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
      content_categories: {
        Row: {
          cover_image_url: string | null
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          cover_image_url?: string | null
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          cover_image_url?: string | null
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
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
          applicable_to: Json | null
          code: string
          created_at: string
          discount_type: string
          discount_value: number
          expires_at: string | null
          id: string
          is_active: boolean
          max_discount_amount: number | null
          max_uses: number | null
          max_uses_per_user: number | null
          min_purchase_amount: number | null
          updated_at: string
          used_count: number
          valid_from: string | null
        }
        Insert: {
          applicable_to?: Json | null
          code: string
          created_at?: string
          discount_type: string
          discount_value: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_discount_amount?: number | null
          max_uses?: number | null
          max_uses_per_user?: number | null
          min_purchase_amount?: number | null
          updated_at?: string
          used_count?: number
          valid_from?: string | null
        }
        Update: {
          applicable_to?: Json | null
          code?: string
          created_at?: string
          discount_type?: string
          discount_value?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_discount_amount?: number | null
          max_uses?: number | null
          max_uses_per_user?: number | null
          min_purchase_amount?: number | null
          updated_at?: string
          used_count?: number
          valid_from?: string | null
        }
        Relationships: []
      }
      course_certificates: {
        Row: {
          certificate_number: string
          certificate_url: string | null
          completion_percentage: number
          course_id: string
          created_at: string | null
          id: string
          issued_at: string | null
          total_hours: number | null
          total_lessons: number
          user_id: string
        }
        Insert: {
          certificate_number: string
          certificate_url?: string | null
          completion_percentage?: number
          course_id: string
          created_at?: string | null
          id?: string
          issued_at?: string | null
          total_hours?: number | null
          total_lessons: number
          user_id: string
        }
        Update: {
          certificate_number?: string
          certificate_url?: string | null
          completion_percentage?: number
          course_id?: string
          created_at?: string | null
          id?: string
          issued_at?: string | null
          total_hours?: number | null
          total_lessons?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_certificates_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_lessons: {
        Row: {
          audio_url: string | null
          content: string | null
          cover_image: string | null
          created_at: string | null
          description: string | null
          duration_minutes: number | null
          id: string
          is_locked: boolean | null
          journal_prompt: string | null
          module_id: string
          order_index: number
          release_days_after_enrollment: number | null
          subtitle: string | null
          title: string
          updated_at: string | null
          video_url: string | null
        }
        Insert: {
          audio_url?: string | null
          content?: string | null
          cover_image?: string | null
          created_at?: string | null
          description?: string | null
          duration_minutes?: number | null
          id?: string
          is_locked?: boolean | null
          journal_prompt?: string | null
          module_id: string
          order_index?: number
          release_days_after_enrollment?: number | null
          subtitle?: string | null
          title: string
          updated_at?: string | null
          video_url?: string | null
        }
        Update: {
          audio_url?: string | null
          content?: string | null
          cover_image?: string | null
          created_at?: string | null
          description?: string | null
          duration_minutes?: number | null
          id?: string
          is_locked?: boolean | null
          journal_prompt?: string | null
          module_id?: string
          order_index?: number
          release_days_after_enrollment?: number | null
          subtitle?: string | null
          title?: string
          updated_at?: string | null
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
          created_at: string | null
          description: string | null
          id: string
          order_index: number
          title: string
          updated_at: string | null
        }
        Insert: {
          course_id: string
          created_at?: string | null
          description?: string | null
          id?: string
          order_index?: number
          title: string
          updated_at?: string | null
        }
        Update: {
          course_id?: string
          created_at?: string | null
          description?: string | null
          id?: string
          order_index?: number
          title?: string
          updated_at?: string | null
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
          cover_image: string | null
          created_at: string | null
          description: string | null
          id: string
          is_published: boolean
          order_index: number
          pillar_id: string
          title: string
          total_duration_minutes: number | null
          updated_at: string | null
        }
        Insert: {
          cover_image?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_published?: boolean
          order_index?: number
          pillar_id: string
          title: string
          total_duration_minutes?: number | null
          updated_at?: string | null
        }
        Update: {
          cover_image?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_published?: boolean
          order_index?: number
          pillar_id?: string
          title?: string
          total_duration_minutes?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      crm_events: {
        Row: {
          created_at: string | null
          event_data: Json | null
          event_id: string | null
          event_type: string
          id: string
          payload: Json | null
          response: Json | null
          session_id: string | null
          status: string | null
          timestamp: string | null
          user_email: string | null
          user_id: string | null
          user_name: string | null
          webhook_sent: boolean | null
          webhook_sent_at: string | null
        }
        Insert: {
          created_at?: string | null
          event_data?: Json | null
          event_id?: string | null
          event_type: string
          id?: string
          payload?: Json | null
          response?: Json | null
          session_id?: string | null
          status?: string | null
          timestamp?: string | null
          user_email?: string | null
          user_id?: string | null
          user_name?: string | null
          webhook_sent?: boolean | null
          webhook_sent_at?: string | null
        }
        Update: {
          created_at?: string | null
          event_data?: Json | null
          event_id?: string | null
          event_type?: string
          id?: string
          payload?: Json | null
          response?: Json | null
          session_id?: string | null
          status?: string | null
          timestamp?: string | null
          user_email?: string | null
          user_id?: string | null
          user_name?: string | null
          webhook_sent?: boolean | null
          webhook_sent_at?: string | null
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
          content_ids: string[] | null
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
          content_ids?: string[] | null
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
          content_ids?: string[] | null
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
      data_deletion_requests: {
        Row: {
          completed_at: string | null
          confirmation_code: string
          created_at: string | null
          facebook_user_id: string
          id: string
          requested_at: string | null
          status: string
          user_id: string | null
        }
        Insert: {
          completed_at?: string | null
          confirmation_code: string
          created_at?: string | null
          facebook_user_id: string
          id?: string
          requested_at?: string | null
          status?: string
          user_id?: string | null
        }
        Update: {
          completed_at?: string | null
          confirmation_code?: string
          created_at?: string | null
          facebook_user_id?: string
          id?: string
          requested_at?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: []
      }
      digital_deliveries: {
        Row: {
          access_granted: boolean | null
          created_at: string | null
          download_url: string | null
          expires_at: string | null
          id: string
          order_id: string | null
          order_item_id: string | null
          user_id: string | null
        }
        Insert: {
          access_granted?: boolean | null
          created_at?: string | null
          download_url?: string | null
          expires_at?: string | null
          id?: string
          order_id?: string | null
          order_item_id?: string | null
          user_id?: string | null
        }
        Update: {
          access_granted?: boolean | null
          created_at?: string | null
          download_url?: string | null
          expires_at?: string | null
          id?: string
          order_id?: string | null
          order_item_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "digital_deliveries_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "digital_deliveries_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      document_references: {
        Row: {
          category: string
          content: string
          created_at: string | null
          file_name: string
          file_type: string
          folder: string | null
          id: string
          storage_path: string | null
          title: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          category?: string
          content: string
          created_at?: string | null
          file_name: string
          file_type: string
          folder?: string | null
          id?: string
          storage_path?: string | null
          title: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string | null
          file_name?: string
          file_type?: string
          folder?: string | null
          id?: string
          storage_path?: string | null
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      email_queue: {
        Row: {
          created_at: string | null
          error_message: string | null
          from_email: string | null
          html_content: string
          id: string
          max_retries: number | null
          recipient_emails: string[]
          reply_to_email: string | null
          retry_count: number | null
          sent_at: string | null
          status: string
          subject: string
          text_content: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          error_message?: string | null
          from_email?: string | null
          html_content: string
          id?: string
          max_retries?: number | null
          recipient_emails: string[]
          reply_to_email?: string | null
          retry_count?: number | null
          sent_at?: string | null
          status?: string
          subject: string
          text_content?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          error_message?: string | null
          from_email?: string | null
          html_content?: string
          id?: string
          max_retries?: number | null
          recipient_emails?: string[]
          reply_to_email?: string | null
          retry_count?: number | null
          sent_at?: string | null
          status?: string
          subject?: string
          text_content?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      event_customizations: {
        Row: {
          created_at: string | null
          event_id: string
          id: string
          invitation_text: string | null
          prompt_questions: Json | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          event_id: string
          id?: string
          invitation_text?: string | null
          prompt_questions?: Json | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          event_id?: string
          id?: string
          invitation_text?: string | null
          prompt_questions?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_customizations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_reminders: {
        Row: {
          created_at: string | null
          family_event_id: string
          id: string
          is_sent: boolean | null
          reminder_date: string
          sent_at: string | null
        }
        Insert: {
          created_at?: string | null
          family_event_id: string
          id?: string
          is_sent?: boolean | null
          reminder_date: string
          sent_at?: string | null
        }
        Update: {
          created_at?: string | null
          family_event_id?: string
          id?: string
          is_sent?: boolean | null
          reminder_date?: string
          sent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_reminders_family_event_id_fkey"
            columns: ["family_event_id"]
            isOneToOne: false
            referencedRelation: "family_events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          avatar_image: string | null
          background_music: string | null
          cover_image: string | null
          created_at: string | null
          delivery_date: string
          id: string
          is_favorite: boolean | null
          occasion: string
          organizer_address: string | null
          organizer_email: string | null
          organizer_name: string | null
          recipient_names: string
          selected_prompts: string[] | null
          show_cover_on_portal: boolean | null
          status: string
          title: string | null
          user_id: string | null
          video_dimension: string | null
          years_count: string | null
        }
        Insert: {
          avatar_image?: string | null
          background_music?: string | null
          cover_image?: string | null
          created_at?: string | null
          delivery_date: string
          id: string
          is_favorite?: boolean | null
          occasion: string
          organizer_address?: string | null
          organizer_email?: string | null
          organizer_name?: string | null
          recipient_names: string
          selected_prompts?: string[] | null
          show_cover_on_portal?: boolean | null
          status?: string
          title?: string | null
          user_id?: string | null
          video_dimension?: string | null
          years_count?: string | null
        }
        Update: {
          avatar_image?: string | null
          background_music?: string | null
          cover_image?: string | null
          created_at?: string | null
          delivery_date?: string
          id?: string
          is_favorite?: boolean | null
          occasion?: string
          organizer_address?: string | null
          organizer_email?: string | null
          organizer_name?: string | null
          recipient_names?: string
          selected_prompts?: string[] | null
          show_cover_on_portal?: boolean | null
          status?: string
          title?: string | null
          user_id?: string | null
          video_dimension?: string | null
          years_count?: string | null
        }
        Relationships: []
      }
      family_events: {
        Row: {
          color: string | null
          created_at: string | null
          description: string | null
          event_date: string
          event_type: string
          family_member_name: string | null
          id: string
          is_recurring: boolean | null
          recurrence_pattern: string | null
          reminder_days_before: number | null
          reminder_enabled: boolean | null
          title: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          event_date: string
          event_type: string
          family_member_name?: string | null
          id?: string
          is_recurring?: boolean | null
          recurrence_pattern?: string | null
          reminder_days_before?: number | null
          reminder_enabled?: boolean | null
          title: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          event_date?: string
          event_type?: string
          family_member_name?: string | null
          id?: string
          is_recurring?: boolean | null
          recurrence_pattern?: string | null
          reminder_days_before?: number | null
          reminder_enabled?: boolean | null
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      global_stripe_config: {
        Row: {
          created_at: string | null
          id: number
          is_test_mode: boolean | null
          publishable_key: string | null
          secret_key: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: number
          is_test_mode?: boolean | null
          publishable_key?: string | null
          secret_key?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: number
          is_test_mode?: boolean | null
          publishable_key?: string | null
          secret_key?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      gratitude_entries: {
        Row: {
          created_at: string | null
          entry_text: string
          id: string
          is_favorite: boolean | null
          mood: string | null
          tags: string[] | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          entry_text: string
          id?: string
          is_favorite?: boolean | null
          mood?: string | null
          tags?: string[] | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          entry_text?: string
          id?: string
          is_favorite?: boolean | null
          mood?: string | null
          tags?: string[] | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      gratitude_favorites: {
        Row: {
          created_at: string | null
          gratitude_id: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          gratitude_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          gratitude_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gratitude_favorites_gratitude_id_fkey"
            columns: ["gratitude_id"]
            isOneToOne: false
            referencedRelation: "gratitude_library"
            referencedColumns: ["id"]
          },
        ]
      }
      gratitude_library: {
        Row: {
          audio_url: string | null
          category: string
          created_at: string | null
          display_order: number | null
          has_audio: boolean | null
          id: string
          image_url: string | null
          is_active: boolean | null
          lesson_id: string | null
          module_number: number | null
          pillar_id: string | null
          prerequisites: Json | null
          program_day: number | null
          program_id: string | null
          program_week: number | null
          prompt: string
          sequence_order: number | null
          updated_at: string | null
        }
        Insert: {
          audio_url?: string | null
          category: string
          created_at?: string | null
          display_order?: number | null
          has_audio?: boolean | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          lesson_id?: string | null
          module_number?: number | null
          pillar_id?: string | null
          prerequisites?: Json | null
          program_day?: number | null
          program_id?: string | null
          program_week?: number | null
          prompt: string
          sequence_order?: number | null
          updated_at?: string | null
        }
        Update: {
          audio_url?: string | null
          category?: string
          created_at?: string | null
          display_order?: number | null
          has_audio?: boolean | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          lesson_id?: string | null
          module_number?: number | null
          pillar_id?: string | null
          prerequisites?: Json | null
          program_day?: number | null
          program_id?: string | null
          program_week?: number | null
          prompt?: string
          sequence_order?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gratitude_library_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gratitude_library_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      habit_completions: {
        Row: {
          completed_date: string
          created_at: string
          habit_id: string
          id: string
          notes: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_date?: string
          created_at?: string
          habit_id: string
          id?: string
          notes?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_date?: string
          created_at?: string
          habit_id?: string
          id?: string
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "habit_completions_habit_id_fkey"
            columns: ["habit_id"]
            isOneToOne: false
            referencedRelation: "habits"
            referencedColumns: ["id"]
          },
        ]
      }
      habits: {
        Row: {
          category: string | null
          color: string | null
          created_at: string | null
          current_streak: number | null
          description: string | null
          frequency: string
          icon: string | null
          id: string
          is_active: boolean | null
          longest_streak: number | null
          pillar_id: string | null
          reminder_enabled: boolean | null
          reminder_time: string | null
          target_count: number | null
          title: string
          total_completions: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          category?: string | null
          color?: string | null
          created_at?: string | null
          current_streak?: number | null
          description?: string | null
          frequency?: string
          icon?: string | null
          id?: string
          is_active?: boolean | null
          longest_streak?: number | null
          pillar_id?: string | null
          reminder_enabled?: boolean | null
          reminder_time?: string | null
          target_count?: number | null
          title: string
          total_completions?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          category?: string | null
          color?: string | null
          created_at?: string | null
          current_streak?: number | null
          description?: string | null
          frequency?: string
          icon?: string | null
          id?: string
          is_active?: boolean | null
          longest_streak?: number | null
          pillar_id?: string | null
          reminder_enabled?: boolean | null
          reminder_time?: string | null
          target_count?: number | null
          title?: string
          total_completions?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "habits_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      integrations: {
        Row: {
          api_key: string | null
          api_url: string | null
          config_data: Json | null
          created_at: string | null
          id: string
          integration_name: string
          is_enabled: boolean | null
          updated_at: string | null
          webhook_url: string | null
        }
        Insert: {
          api_key?: string | null
          api_url?: string | null
          config_data?: Json | null
          created_at?: string | null
          id?: string
          integration_name: string
          is_enabled?: boolean | null
          updated_at?: string | null
          webhook_url?: string | null
        }
        Update: {
          api_key?: string | null
          api_url?: string | null
          config_data?: Json | null
          created_at?: string | null
          id?: string
          integration_name?: string
          is_enabled?: boolean | null
          updated_at?: string | null
          webhook_url?: string | null
        }
        Relationships: []
      }
      invitees: {
        Row: {
          created_at: string | null
          email: string | null
          event_id: string
          id: string
          invitation_token: string | null
          invited_at: string | null
          metadata: Json | null
          name: string | null
          phone: string | null
          rsvp_at: string | null
          status: string
          submitted_at: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          event_id: string
          id?: string
          invitation_token?: string | null
          invited_at?: string | null
          metadata?: Json | null
          name?: string | null
          phone?: string | null
          rsvp_at?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          event_id?: string
          id?: string
          invitation_token?: string | null
          invited_at?: string | null
          metadata?: Json | null
          name?: string | null
          phone?: string | null
          rsvp_at?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invitees_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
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
      lesson_quizzes: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_required: boolean
          lesson_id: string
          max_attempts: number | null
          order_index: number
          passing_score: number
          time_limit_minutes: number | null
          title: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_required?: boolean
          lesson_id: string
          max_attempts?: number | null
          order_index?: number
          passing_score?: number
          time_limit_minutes?: number | null
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_required?: boolean
          lesson_id?: string
          max_attempts?: number | null
          order_index?: number
          passing_score?: number
          time_limit_minutes?: number | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lesson_quizzes_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_schedules: {
        Row: {
          created_at: string | null
          days_after_enrollment: number | null
          id: string
          lesson_id: string
          prerequisite_lesson_id: string | null
          unlock_date: string | null
          unlock_type: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          days_after_enrollment?: number | null
          id?: string
          lesson_id: string
          prerequisite_lesson_id?: string | null
          unlock_date?: string | null
          unlock_type: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          days_after_enrollment?: number | null
          id?: string
          lesson_id?: string
          prerequisite_lesson_id?: string | null
          unlock_date?: string | null
          unlock_type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lesson_schedules_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: true
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_schedules_prerequisite_lesson_id_fkey"
            columns: ["prerequisite_lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_tasks: {
        Row: {
          content: string | null
          created_at: string | null
          description: string | null
          id: string
          lesson_id: string
          order_index: number
          task_type: string
          title: string
        }
        Insert: {
          content?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          lesson_id: string
          order_index?: number
          task_type: string
          title: string
        }
        Update: {
          content?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          lesson_id?: string
          order_index?: number
          task_type?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_tasks_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      master_agent_sections: {
        Row: {
          created_at: string | null
          display_order: number
          id: string
          section_content: string
          section_key: string
          section_title: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          display_order?: number
          id?: string
          section_content: string
          section_key: string
          section_title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          display_order?: number
          id?: string
          section_content?: string
          section_key?: string
          section_title?: string
          updated_at?: string | null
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
          uploaded_by: string | null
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
          uploaded_by?: string | null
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
          uploaded_by?: string | null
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
      meditation_favorites: {
        Row: {
          created_at: string | null
          id: string
          meditation_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          meditation_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          meditation_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meditation_favorites_meditation_id_fkey"
            columns: ["meditation_id"]
            isOneToOne: false
            referencedRelation: "meditation_library"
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
          has_audio: boolean | null
          id: string
          image_url: string | null
          is_active: boolean | null
          lesson_id: string | null
          module_number: number | null
          pillar_id: string | null
          prerequisites: Json | null
          program_day: number | null
          program_id: string | null
          program_week: number | null
          sequence_order: number | null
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
          has_audio?: boolean | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          lesson_id?: string | null
          module_number?: number | null
          pillar_id?: string | null
          prerequisites?: Json | null
          program_day?: number | null
          program_id?: string | null
          program_week?: number | null
          sequence_order?: number | null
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
          has_audio?: boolean | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          lesson_id?: string | null
          module_number?: number | null
          pillar_id?: string | null
          prerequisites?: Json | null
          program_day?: number | null
          program_id?: string | null
          program_week?: number | null
          sequence_order?: number | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meditation_library_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meditation_library_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      module_completions: {
        Row: {
          completed_at: string | null
          completion_source: string
          content_id: string
          content_type: string
          created_at: string | null
          day_number: number | null
          enrollment_id: string
          id: string
          metadata: Json | null
          module_number: number
          noem_session_id: string | null
          notes: string | null
          program_id: string
          rating: number | null
          session_duration: number | null
          user_id: string
          week_number: number | null
        }
        Insert: {
          completed_at?: string | null
          completion_source?: string
          content_id: string
          content_type: string
          created_at?: string | null
          day_number?: number | null
          enrollment_id: string
          id?: string
          metadata?: Json | null
          module_number: number
          noem_session_id?: string | null
          notes?: string | null
          program_id: string
          rating?: number | null
          session_duration?: number | null
          user_id: string
          week_number?: number | null
        }
        Update: {
          completed_at?: string | null
          completion_source?: string
          content_id?: string
          content_type?: string
          created_at?: string | null
          day_number?: number | null
          enrollment_id?: string
          id?: string
          metadata?: Json | null
          module_number?: number
          noem_session_id?: string | null
          notes?: string | null
          program_id?: string
          rating?: number | null
          session_duration?: number | null
          user_id?: string
          week_number?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "module_completions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "program_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "module_completions_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      noem_agents: {
        Row: {
          agent_id: string
          agent_name: string
          created_at: string | null
          id: string
          is_active: boolean
          pillar_id: string
          pillar_name: string
          updated_at: string | null
          webhook_url: string | null
        }
        Insert: {
          agent_id: string
          agent_name: string
          created_at?: string | null
          id?: string
          is_active?: boolean
          pillar_id: string
          pillar_name: string
          updated_at?: string | null
          webhook_url?: string | null
        }
        Update: {
          agent_id?: string
          agent_name?: string
          created_at?: string | null
          id?: string
          is_active?: boolean
          pillar_id?: string
          pillar_name?: string
          updated_at?: string | null
          webhook_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "noem_agents_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: true
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      noem_ai_webhook_logs: {
        Row: {
          created_at: string | null
          error_message: string | null
          execution_time_ms: number | null
          id: string
          request_payload: Json | null
          response_payload: Json | null
          status_code: number | null
          success: boolean | null
          user_id: string | null
          webhook_id: string | null
        }
        Insert: {
          created_at?: string | null
          error_message?: string | null
          execution_time_ms?: number | null
          id?: string
          request_payload?: Json | null
          response_payload?: Json | null
          status_code?: number | null
          success?: boolean | null
          user_id?: string | null
          webhook_id?: string | null
        }
        Update: {
          created_at?: string | null
          error_message?: string | null
          execution_time_ms?: number | null
          id?: string
          request_payload?: Json | null
          response_payload?: Json | null
          status_code?: number | null
          success?: boolean | null
          user_id?: string | null
          webhook_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "noem_ai_webhook_logs_webhook_id_fkey"
            columns: ["webhook_id"]
            isOneToOne: false
            referencedRelation: "noem_ai_webhooks"
            referencedColumns: ["id"]
          },
        ]
      }
      noem_ai_webhooks: {
        Row: {
          created_at: string | null
          data_properties: Json | null
          description: string | null
          endpoint_url: string
          events: string[] | null
          headers: Json | null
          hide_function_log: boolean | null
          id: string
          is_active: boolean | null
          method: string
          name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          data_properties?: Json | null
          description?: string | null
          endpoint_url: string
          events?: string[] | null
          headers?: Json | null
          hide_function_log?: boolean | null
          id?: string
          is_active?: boolean | null
          method?: string
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          data_properties?: Json | null
          description?: string | null
          endpoint_url?: string
          events?: string[] | null
          headers?: Json | null
          hide_function_log?: boolean | null
          id?: string
          is_active?: boolean | null
          method?: string
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      noem_chat_sessions: {
        Row: {
          agent_id: string
          created_at: string | null
          id: string
          messages: Json
          pillar_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          agent_id: string
          created_at?: string | null
          id?: string
          messages?: Json
          pillar_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          agent_id?: string
          created_at?: string | null
          id?: string
          messages?: Json
          pillar_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "noem_chat_sessions_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      noem_instructions_log: {
        Row: {
          accepted: boolean
          created_at: string | null
          id: string
          instruction_type: string
          payload: Json
          reason: string | null
          result: Json | null
          user_id: string
        }
        Insert: {
          accepted?: boolean
          created_at?: string | null
          id?: string
          instruction_type: string
          payload: Json
          reason?: string | null
          result?: Json | null
          user_id: string
        }
        Update: {
          accepted?: boolean
          created_at?: string | null
          id?: string
          instruction_type?: string
          payload?: Json
          reason?: string | null
          result?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      oauth_access_tokens: {
        Row: {
          client_id: string
          created_at: string | null
          expires_at: string
          id: string
          revoked: boolean | null
          revoked_at: string | null
          scope: string
          token: string
          user_id: string
        }
        Insert: {
          client_id: string
          created_at?: string | null
          expires_at: string
          id?: string
          revoked?: boolean | null
          revoked_at?: string | null
          scope: string
          token: string
          user_id: string
        }
        Update: {
          client_id?: string
          created_at?: string | null
          expires_at?: string
          id?: string
          revoked?: boolean | null
          revoked_at?: string | null
          scope?: string
          token?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "oauth_access_tokens_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "oauth_clients"
            referencedColumns: ["client_id"]
          },
        ]
      }
      oauth_authorization_codes: {
        Row: {
          client_id: string
          code: string
          code_challenge: string | null
          code_challenge_method: string | null
          created_at: string | null
          expires_at: string
          id: string
          redirect_uri: string
          scope: string
          used: boolean | null
          used_at: string | null
          user_id: string
        }
        Insert: {
          client_id: string
          code: string
          code_challenge?: string | null
          code_challenge_method?: string | null
          created_at?: string | null
          expires_at: string
          id?: string
          redirect_uri: string
          scope: string
          used?: boolean | null
          used_at?: string | null
          user_id: string
        }
        Update: {
          client_id?: string
          code?: string
          code_challenge?: string | null
          code_challenge_method?: string | null
          created_at?: string | null
          expires_at?: string
          id?: string
          redirect_uri?: string
          scope?: string
          used?: boolean | null
          used_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "oauth_authorization_codes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "oauth_clients"
            referencedColumns: ["client_id"]
          },
        ]
      }
      oauth_clients: {
        Row: {
          allowed_scopes: string[] | null
          client_id: string
          client_secret: string
          created_at: string | null
          created_by: string | null
          description: string | null
          icon_url: string | null
          id: string
          is_active: boolean | null
          name: string
          redirect_uris: string[]
          updated_at: string | null
          website_url: string | null
        }
        Insert: {
          allowed_scopes?: string[] | null
          client_id: string
          client_secret: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          icon_url?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          redirect_uris: string[]
          updated_at?: string | null
          website_url?: string | null
        }
        Update: {
          allowed_scopes?: string[] | null
          client_id?: string
          client_secret?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          icon_url?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          redirect_uris?: string[]
          updated_at?: string | null
          website_url?: string | null
        }
        Relationships: []
      }
      oauth_refresh_tokens: {
        Row: {
          access_token_id: string | null
          client_id: string
          created_at: string | null
          expires_at: string
          id: string
          revoked: boolean | null
          revoked_at: string | null
          scope: string
          token: string
          user_id: string
        }
        Insert: {
          access_token_id?: string | null
          client_id: string
          created_at?: string | null
          expires_at: string
          id?: string
          revoked?: boolean | null
          revoked_at?: string | null
          scope: string
          token: string
          user_id: string
        }
        Update: {
          access_token_id?: string | null
          client_id?: string
          created_at?: string | null
          expires_at?: string
          id?: string
          revoked?: boolean | null
          revoked_at?: string | null
          scope?: string
          token?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "oauth_refresh_tokens_access_token_id_fkey"
            columns: ["access_token_id"]
            isOneToOne: false
            referencedRelation: "oauth_access_tokens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "oauth_refresh_tokens_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "oauth_clients"
            referencedColumns: ["client_id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string | null
          id: string
          order_id: string | null
          product_id: string | null
          product_name: string
          quantity: number
          total_price: number
          unit_price: number
          variation_id: string | null
          variation_name: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          order_id?: string | null
          product_id?: string | null
          product_name: string
          quantity: number
          total_price: number
          unit_price: number
          variation_id?: string | null
          variation_name?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          order_id?: string | null
          product_id?: string | null
          product_name?: string
          quantity?: number
          total_price?: number
          unit_price?: number
          variation_id?: string | null
          variation_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variation_id_fkey"
            columns: ["variation_id"]
            isOneToOne: false
            referencedRelation: "product_variations"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          billing_address: Json | null
          coupon_code: string | null
          created_at: string | null
          currency: string | null
          discount_amount: number | null
          id: string
          metadata: Json | null
          order_number: string
          shipping_address: Json | null
          status: string | null
          stripe_payment_intent_id: string | null
          stripe_session_id: string | null
          subtotal: number
          tax_amount: number | null
          total_amount: number
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          billing_address?: Json | null
          coupon_code?: string | null
          created_at?: string | null
          currency?: string | null
          discount_amount?: number | null
          id?: string
          metadata?: Json | null
          order_number: string
          shipping_address?: Json | null
          status?: string | null
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          subtotal: number
          tax_amount?: number | null
          total_amount: number
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          billing_address?: Json | null
          coupon_code?: string | null
          created_at?: string | null
          currency?: string | null
          discount_amount?: number | null
          id?: string
          metadata?: Json | null
          order_number?: string
          shipping_address?: Json | null
          status?: string | null
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          subtotal?: number
          tax_amount?: number | null
          total_amount?: number
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      pillar_agent_sections: {
        Row: {
          agent_id: string
          created_at: string | null
          display_order: number | null
          id: string
          section_content: string | null
          section_key: string
          section_title: string
          updated_at: string | null
        }
        Insert: {
          agent_id: string
          created_at?: string | null
          display_order?: number | null
          id?: string
          section_content?: string | null
          section_key: string
          section_title: string
          updated_at?: string | null
        }
        Update: {
          agent_id?: string
          created_at?: string | null
          display_order?: number | null
          id?: string
          section_content?: string | null
          section_key?: string
          section_title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pillar_agent_sections_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "pillar_agents"
            referencedColumns: ["id"]
          },
        ]
      }
      pillar_agents: {
        Row: {
          agent_description: string | null
          agent_name: string | null
          created_at: string | null
          created_by: string | null
          id: string
          is_active: boolean | null
          pillar_id: string
          updated_at: string | null
        }
        Insert: {
          agent_description?: string | null
          agent_name?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          pillar_id: string
          updated_at?: string | null
        }
        Update: {
          agent_description?: string | null
          agent_name?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          pillar_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pillar_agents_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: true
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      pillar_progress: {
        Row: {
          completed_activities: number
          created_at: string | null
          id: string
          last_activity_date: string | null
          pillar_id: string
          pillar_name: string
          progress_percentage: number
          total_activities: number
          updated_at: string | null
          user_id: string
        }
        Insert: {
          completed_activities?: number
          created_at?: string | null
          id?: string
          last_activity_date?: string | null
          pillar_id: string
          pillar_name: string
          progress_percentage?: number
          total_activities?: number
          updated_at?: string | null
          user_id: string
        }
        Update: {
          completed_activities?: number
          created_at?: string | null
          id?: string
          last_activity_date?: string | null
          pillar_id?: string
          pillar_name?: string
          progress_percentage?: number
          total_activities?: number
          updated_at?: string | null
          user_id?: string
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
      pricing_plans: {
        Row: {
          billing_interval: string | null
          created_at: string | null
          currency: string | null
          features: Json | null
          id: string
          is_active: boolean | null
          plan_type: string
          price: number
          stripe_price_id: string | null
          updated_at: string | null
        }
        Insert: {
          billing_interval?: string | null
          created_at?: string | null
          currency?: string | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          plan_type: string
          price: number
          stripe_price_id?: string | null
          updated_at?: string | null
        }
        Update: {
          billing_interval?: string | null
          created_at?: string | null
          currency?: string | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          plan_type?: string
          price?: number
          stripe_price_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      product_variations: {
        Row: {
          created_at: string | null
          id: string
          inventory_count: number | null
          is_active: boolean | null
          name: string
          price_modifier: number | null
          product_id: string | null
          sku: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          inventory_count?: number | null
          is_active?: boolean | null
          name: string
          price_modifier?: number | null
          product_id?: string | null
          sku?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          inventory_count?: number | null
          is_active?: boolean | null
          name?: string
          price_modifier?: number | null
          product_id?: string | null
          sku?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_variations_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          base_price: number
          created_at: string | null
          currency: string | null
          description: string | null
          id: string
          inventory_count: number | null
          is_active: boolean | null
          metadata: Json | null
          name: string
          stripe_product_id: string | null
          type: string
          updated_at: string | null
        }
        Insert: {
          base_price: number
          created_at?: string | null
          currency?: string | null
          description?: string | null
          id?: string
          inventory_count?: number | null
          is_active?: boolean | null
          metadata?: Json | null
          name: string
          stripe_product_id?: string | null
          type?: string
          updated_at?: string | null
        }
        Update: {
          base_price?: number
          created_at?: string | null
          currency?: string | null
          description?: string | null
          id?: string
          inventory_count?: number | null
          is_active?: boolean | null
          metadata?: Json | null
          name?: string
          stripe_product_id?: string | null
          type?: string
          updated_at?: string | null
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
          email_bounce_reason: string | null
          email_bounced: boolean | null
          email_unsubscribed: boolean | null
          email_unsubscribed_at: string | null
          full_name: string | null
          id: string
          is_super_admin: boolean | null
          last_email_engagement: string | null
          metadata: Json | null
          onboarding_completed: boolean | null
          phone: string | null
          plan: string
          role: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          subscription_status: string | null
          subscription_type: string | null
          tts_preferences: Json | null
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          birthday?: string | null
          created_at?: string | null
          crm_lead_id?: string | null
          email?: string | null
          email_bounce_reason?: string | null
          email_bounced?: boolean | null
          email_unsubscribed?: boolean | null
          email_unsubscribed_at?: string | null
          full_name?: string | null
          id: string
          is_super_admin?: boolean | null
          last_email_engagement?: string | null
          metadata?: Json | null
          onboarding_completed?: boolean | null
          phone?: string | null
          plan?: string
          role?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscription_status?: string | null
          subscription_type?: string | null
          tts_preferences?: Json | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          birthday?: string | null
          created_at?: string | null
          crm_lead_id?: string | null
          email?: string | null
          email_bounce_reason?: string | null
          email_bounced?: boolean | null
          email_unsubscribed?: boolean | null
          email_unsubscribed_at?: string | null
          full_name?: string | null
          id?: string
          is_super_admin?: boolean | null
          last_email_engagement?: string | null
          metadata?: Json | null
          onboarding_completed?: boolean | null
          phone?: string | null
          plan?: string
          role?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscription_status?: string | null
          subscription_type?: string | null
          tts_preferences?: Json | null
          updated_at?: string | null
        }
        Relationships: []
      }
      program_enrollments: {
        Row: {
          completion_percentage: number | null
          created_at: string | null
          current_day: number | null
          current_module: number | null
          current_week: number | null
          enrolled_at: string | null
          id: string
          last_activity_date: string | null
          metadata: Json | null
          program_id: string
          status: string
          target_completion_date: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          completion_percentage?: number | null
          created_at?: string | null
          current_day?: number | null
          current_module?: number | null
          current_week?: number | null
          enrolled_at?: string | null
          id?: string
          last_activity_date?: string | null
          metadata?: Json | null
          program_id: string
          status?: string
          target_completion_date?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          completion_percentage?: number | null
          created_at?: string | null
          current_day?: number | null
          current_module?: number | null
          current_week?: number | null
          enrolled_at?: string | null
          id?: string
          last_activity_date?: string | null
          metadata?: Json | null
          program_id?: string
          status?: string
          target_completion_date?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_enrollments_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      programs: {
        Row: {
          auto_enroll_on_signup: boolean
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean
          metadata: Json | null
          name: string
          program_type: string
          slug: string
          total_modules: number
          total_weeks: number
          updated_at: string | null
        }
        Insert: {
          auto_enroll_on_signup?: boolean
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          metadata?: Json | null
          name: string
          program_type?: string
          slug: string
          total_modules?: number
          total_weeks?: number
          updated_at?: string | null
        }
        Update: {
          auto_enroll_on_signup?: boolean
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          metadata?: Json | null
          name?: string
          program_type?: string
          slug?: string
          total_modules?: number
          total_weeks?: number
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
          image_url: string | null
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
          image_url?: string | null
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
          image_url?: string | null
          is_active?: boolean | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      quiz_answers: {
        Row: {
          answer_text: string
          created_at: string | null
          id: string
          is_correct: boolean
          order_index: number
          question_id: string
        }
        Insert: {
          answer_text: string
          created_at?: string | null
          id?: string
          is_correct?: boolean
          order_index?: number
          question_id: string
        }
        Update: {
          answer_text?: string
          created_at?: string | null
          id?: string
          is_correct?: boolean
          order_index?: number
          question_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "quiz_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_attempts: {
        Row: {
          answers: Json | null
          completed_at: string | null
          id: string
          passed: boolean
          quiz_id: string
          score: number
          started_at: string | null
          time_taken_seconds: number | null
          total_points: number
          user_id: string
        }
        Insert: {
          answers?: Json | null
          completed_at?: string | null
          id?: string
          passed: boolean
          quiz_id: string
          score: number
          started_at?: string | null
          time_taken_seconds?: number | null
          total_points: number
          user_id: string
        }
        Update: {
          answers?: Json | null
          completed_at?: string | null
          id?: string
          passed?: boolean
          quiz_id?: string
          score?: number
          started_at?: string | null
          time_taken_seconds?: number | null
          total_points?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "lesson_quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_questions: {
        Row: {
          created_at: string | null
          explanation: string | null
          id: string
          order_index: number
          points: number
          question_text: string
          question_type: string
          quiz_id: string
        }
        Insert: {
          created_at?: string | null
          explanation?: string | null
          id?: string
          order_index?: number
          points?: number
          question_text: string
          question_type: string
          quiz_id: string
        }
        Update: {
          created_at?: string | null
          explanation?: string | null
          id?: string
          order_index?: number
          points?: number
          question_text?: string
          question_type?: string
          quiz_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "lesson_quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      role_change_audit: {
        Row: {
          changed_by: string
          created_at: string | null
          id: string
          new_role: Database["public"]["Enums"]["user_role"]
          old_role: Database["public"]["Enums"]["user_role"] | null
          reason: string | null
          user_id: string
        }
        Insert: {
          changed_by: string
          created_at?: string | null
          id?: string
          new_role: Database["public"]["Enums"]["user_role"]
          old_role?: Database["public"]["Enums"]["user_role"] | null
          reason?: string | null
          user_id: string
        }
        Update: {
          changed_by?: string
          created_at?: string | null
          id?: string
          new_role?: Database["public"]["Enums"]["user_role"]
          old_role?: Database["public"]["Enums"]["user_role"] | null
          reason?: string | null
          user_id?: string
        }
        Relationships: []
      }
      shorts_library: {
        Row: {
          author: string | null
          category: string | null
          created_at: string | null
          display_order: number
          duration: string | null
          id: string
          image_url: string | null
          is_active: boolean
          message: string | null
          title: string | null
          type: string
          updated_at: string | null
          video_url: string | null
        }
        Insert: {
          author?: string | null
          category?: string | null
          created_at?: string | null
          display_order?: number
          duration?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          message?: string | null
          title?: string | null
          type?: string
          updated_at?: string | null
          video_url?: string | null
        }
        Update: {
          author?: string | null
          category?: string | null
          created_at?: string | null
          display_order?: number
          duration?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          message?: string | null
          title?: string | null
          type?: string
          updated_at?: string | null
          video_url?: string | null
        }
        Relationships: []
      }
      site_customization: {
        Row: {
          accent_color: string | null
          background_color: string | null
          border_color: string | null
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
          text_color: string | null
          updated_at: string | null
        }
        Insert: {
          accent_color?: string | null
          background_color?: string | null
          border_color?: string | null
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
          text_color?: string | null
          updated_at?: string | null
        }
        Update: {
          accent_color?: string | null
          background_color?: string | null
          border_color?: string | null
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
          text_color?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          created_at: string | null
          id: string
          key: string
          updated_at: string | null
          value: Json
        }
        Insert: {
          created_at?: string | null
          id?: string
          key: string
          updated_at?: string | null
          value: Json
        }
        Update: {
          created_at?: string | null
          id?: string
          key?: string
          updated_at?: string | null
          value?: Json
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
      support_tickets: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          priority: string | null
          status: string | null
          title: string
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          priority?: string | null
          status?: string | null
          title: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          priority?: string | null
          status?: string | null
          title?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      upsell_products: {
        Row: {
          created_at: string | null
          description: string | null
          display_order: number | null
          id: string
          image_url: string | null
          is_active: boolean | null
          name: string
          price: number
          product_type: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name: string
          price: number
          product_type: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name?: string
          price?: number
          product_type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      user_backups: {
        Row: {
          created_at: string
          data: Json | null
          encrypted: boolean
          id: string
          provider: string
          size: number
          storage_path: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          data?: Json | null
          encrypted?: boolean
          id?: string
          provider?: string
          size?: number
          storage_path?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          data?: Json | null
          encrypted?: boolean
          id?: string
          provider?: string
          size?: number
          storage_path?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_content_interactions: {
        Row: {
          content_id: string
          content_type: string
          created_at: string | null
          id: string
          interaction_type: string
          user_id: string
        }
        Insert: {
          content_id: string
          content_type: string
          created_at?: string | null
          id?: string
          interaction_type: string
          user_id: string
        }
        Update: {
          content_id?: string
          content_type?: string
          created_at?: string | null
          id?: string
          interaction_type?: string
          user_id?: string
        }
        Relationships: []
      }
      user_course_enrollments: {
        Row: {
          completed_at: string | null
          course_id: string
          enrolled_at: string | null
          id: string
          last_accessed_at: string | null
          progress_percentage: number
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          course_id: string
          enrolled_at?: string | null
          id?: string
          last_accessed_at?: string | null
          progress_percentage?: number
          user_id: string
        }
        Update: {
          completed_at?: string | null
          course_id?: string
          enrolled_at?: string | null
          id?: string
          last_accessed_at?: string | null
          progress_percentage?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_course_enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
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
      user_lesson_progress: {
        Row: {
          completed: boolean | null
          completed_at: string | null
          completed_tasks: number | null
          created_at: string | null
          id: string
          last_watched_position: number | null
          lesson_id: string
          total_tasks: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          completed?: boolean | null
          completed_at?: string | null
          completed_tasks?: number | null
          created_at?: string | null
          id?: string
          last_watched_position?: number | null
          lesson_id: string
          total_tasks?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          completed?: boolean | null
          completed_at?: string | null
          completed_tasks?: number | null
          created_at?: string | null
          id?: string
          last_watched_position?: number | null
          lesson_id?: string
          total_tasks?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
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
      user_quiz_attempts: {
        Row: {
          answers_json: Json | null
          attempt_number: number
          created_at: string | null
          id: string
          passed: boolean
          quiz_id: string
          score: number
          time_taken_seconds: number | null
          total_points: number
          user_id: string
        }
        Insert: {
          answers_json?: Json | null
          attempt_number?: number
          created_at?: string | null
          id?: string
          passed?: boolean
          quiz_id: string
          score: number
          time_taken_seconds?: number | null
          total_points: number
          user_id: string
        }
        Update: {
          answers_json?: Json | null
          attempt_number?: number
          created_at?: string | null
          id?: string
          passed?: boolean
          quiz_id?: string
          score?: number
          time_taken_seconds?: number | null
          total_points?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_quiz_attempts_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "lesson_quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_reminders: {
        Row: {
          created_at: string | null
          id: string
          is_sent: boolean | null
          reminder_text: string
          scheduled_for: string
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_sent?: boolean | null
          reminder_text: string
          scheduled_for: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_sent?: boolean | null
          reminder_text?: string
          scheduled_for?: string
          user_id?: string | null
        }
        Relationships: []
      }
      user_token_usage: {
        Row: {
          created_at: string | null
          id: string
          last_reset_date: string
          last_reset_month: string
          tokens_used_month: number
          tokens_used_today: number
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          last_reset_date?: string
          last_reset_month?: string
          tokens_used_month?: number
          tokens_used_today?: number
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          last_reset_date?: string
          last_reset_month?: string
          tokens_used_month?: number
          tokens_used_today?: number
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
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
          lesson_id: string | null
          pillar_id: string | null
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
          lesson_id?: string | null
          pillar_id?: string | null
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
          lesson_id?: string | null
          pillar_id?: string | null
          title?: string
          updated_at?: string | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visualization_library_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      webhooks: {
        Row: {
          created_at: string | null
          events: string[] | null
          id: string
          is_active: boolean | null
          name: string
          secret: string
          updated_at: string | null
          url: string
        }
        Insert: {
          created_at?: string | null
          events?: string[] | null
          id?: string
          is_active?: boolean | null
          name: string
          secret: string
          updated_at?: string | null
          url: string
        }
        Update: {
          created_at?: string | null
          events?: string[] | null
          id?: string
          is_active?: boolean | null
          name?: string
          secret?: string
          updated_at?: string | null
          url?: string
        }
        Relationships: []
      }
    }
    Views: {
      content_library: {
        Row: {
          audio_url: string | null
          category: string | null
          created_at: string | null
          description: string | null
          display_order: number | null
          duration: string | null
          has_audio: boolean | null
          id: string | null
          image_url: string | null
          is_active: boolean | null
          module_number: number | null
          prerequisites: Json | null
          program_day: number | null
          program_id: string | null
          program_week: number | null
          sequence_order: number | null
          title: string | null
          type: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      cleanup_expired_oauth_data: { Args: never; Returns: undefined }
      has_role_level: {
        Args: {
          required_role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Returns: boolean
      }
      increment_coupon_usage: {
        Args: { coupon_id_arg: string }
        Returns: undefined
      }
      is_admin:
        | { Args: { user_id: string }; Returns: boolean }
        | { Args: never; Returns: boolean }
      reset_daily_tokens: { Args: never; Returns: undefined }
      reset_monthly_tokens: { Args: never; Returns: undefined }
    }
    Enums: {
      user_role: "user" | "premium" | "admin" | "owner" | "superadmin"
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
      user_role: ["user", "premium", "admin", "owner", "superadmin"],
    },
  },
} as const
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
      activity_logs: {
        Row: {
          action_type: string
          created_at: string | null
          description: string
          event_id: string
          id: string
          metadata: Json | null
          user_id: string | null
        }
        Insert: {
          action_type: string
          created_at?: string | null
          description: string
          event_id: string
          id?: string
          metadata?: Json | null
          user_id?: string | null
        }
        Update: {
          action_type?: string
          created_at?: string | null
          description?: string
          event_id?: string
          id?: string
          metadata?: Json | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_logs_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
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
      affirmation_favorites: {
        Row: {
          affirmation_id: string
          created_at: string | null
          id: string
          user_id: string
        }
        Insert: {
          affirmation_id: string
          created_at?: string | null
          id?: string
          user_id: string
        }
        Update: {
          affirmation_id?: string
          created_at?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "affirmation_favorites_affirmation_id_fkey"
            columns: ["affirmation_id"]
            isOneToOne: false
            referencedRelation: "affirmation_library"
            referencedColumns: ["id"]
          },
        ]
      }
      affirmation_library: {
        Row: {
          audio_url: string | null
          category: string
          content: string
          created_at: string | null
          display_order: number | null
          has_audio: boolean | null
          id: string
          image_url: string | null
          is_active: boolean | null
          lesson_id: string | null
          module_number: number | null
          pillar_id: string | null
          prerequisites: Json | null
          program_day: number | null
          program_id: string | null
          program_week: number | null
          sequence_order: number | null
          title: string
          updated_at: string | null
        }
        Insert: {
          audio_url?: string | null
          category: string
          content: string
          created_at?: string | null
          display_order?: number | null
          has_audio?: boolean | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          lesson_id?: string | null
          module_number?: number | null
          pillar_id?: string | null
          prerequisites?: Json | null
          program_day?: number | null
          program_id?: string | null
          program_week?: number | null
          sequence_order?: number | null
          title: string
          updated_at?: string | null
        }
        Update: {
          audio_url?: string | null
          category?: string
          content?: string
          created_at?: string | null
          display_order?: number | null
          has_audio?: boolean | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          lesson_id?: string | null
          module_number?: number | null
          pillar_id?: string | null
          prerequisites?: Json | null
          program_day?: number | null
          program_id?: string | null
          program_week?: number | null
          sequence_order?: number | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "affirmation_library_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "affirmation_library_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      affirmation_reviews: {
        Row: {
          affirmation_category: string
          created_at: string | null
          id: string
          rating: number
          review_text: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          affirmation_category: string
          created_at?: string | null
          id?: string
          rating: number
          review_text?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          affirmation_category?: string
          created_at?: string | null
          id?: string
          rating?: number
          review_text?: string | null
          updated_at?: string | null
          user_id?: string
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
          metadata: Json | null
          session_date: string
          user_id: string
          user_message: string
        }
        Insert: {
          ai_response?: string | null
          created_at?: string
          id?: string
          metadata?: Json | null
          session_date?: string
          user_id: string
          user_message: string
        }
        Update: {
          ai_response?: string | null
          created_at?: string
          id?: string
          metadata?: Json | null
          session_date?: string
          user_id?: string
          user_message?: string
        }
        Relationships: []
      }
      background_jobs: {
        Row: {
          completed_at: string | null
          created_at: string | null
          error_message: string | null
          id: string
          job_type: string
          max_retries: number | null
          payload: Json
          result: Json | null
          retry_count: number | null
          started_at: string | null
          status: string
          updated_at: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          job_type: string
          max_retries?: number | null
          payload?: Json
          result?: Json | null
          retry_count?: number | null
          started_at?: string | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          job_type?: string
          max_retries?: number | null
          payload?: Json
          result?: Json | null
          retry_count?: number | null
          started_at?: string | null
          status?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      cart_items: {
        Row: {
          created_at: string | null
          id: string
          price_at_add: number
          product_id: string | null
          quantity: number
          user_id: string
          variation_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          price_at_add: number
          product_id?: string | null
          quantity?: number
          user_id: string
          variation_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          price_at_add?: number
          product_id?: string | null
          quantity?: number
          user_id?: string
          variation_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_variation_id_fkey"
            columns: ["variation_id"]
            isOneToOne: false
            referencedRelation: "product_variations"
            referencedColumns: ["id"]
          },
        ]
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
      content_categories: {
        Row: {
          cover_image_url: string | null
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          cover_image_url?: string | null
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          cover_image_url?: string | null
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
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
          applicable_to: Json | null
          code: string
          created_at: string
          discount_type: string
          discount_value: number
          expires_at: string | null
          id: string
          is_active: boolean
          max_discount_amount: number | null
          max_uses: number | null
          max_uses_per_user: number | null
          min_purchase_amount: number | null
          updated_at: string
          used_count: number
          valid_from: string | null
        }
        Insert: {
          applicable_to?: Json | null
          code: string
          created_at?: string
          discount_type: string
          discount_value: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_discount_amount?: number | null
          max_uses?: number | null
          max_uses_per_user?: number | null
          min_purchase_amount?: number | null
          updated_at?: string
          used_count?: number
          valid_from?: string | null
        }
        Update: {
          applicable_to?: Json | null
          code?: string
          created_at?: string
          discount_type?: string
          discount_value?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_discount_amount?: number | null
          max_uses?: number | null
          max_uses_per_user?: number | null
          min_purchase_amount?: number | null
          updated_at?: string
          used_count?: number
          valid_from?: string | null
        }
        Relationships: []
      }
      course_certificates: {
        Row: {
          certificate_number: string
          certificate_url: string | null
          completion_percentage: number
          course_id: string
          created_at: string | null
          id: string
          issued_at: string | null
          total_hours: number | null
          total_lessons: number
          user_id: string
        }
        Insert: {
          certificate_number: string
          certificate_url?: string | null
          completion_percentage?: number
          course_id: string
          created_at?: string | null
          id?: string
          issued_at?: string | null
          total_hours?: number | null
          total_lessons: number
          user_id: string
        }
        Update: {
          certificate_number?: string
          certificate_url?: string | null
          completion_percentage?: number
          course_id?: string
          created_at?: string | null
          id?: string
          issued_at?: string | null
          total_hours?: number | null
          total_lessons?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_certificates_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_lessons: {
        Row: {
          audio_url: string | null
          content: string | null
          cover_image: string | null
          created_at: string | null
          description: string | null
          duration_minutes: number | null
          id: string
          is_locked: boolean | null
          journal_prompt: string | null
          module_id: string
          order_index: number
          release_days_after_enrollment: number | null
          subtitle: string | null
          title: string
          updated_at: string | null
          video_url: string | null
        }
        Insert: {
          audio_url?: string | null
          content?: string | null
          cover_image?: string | null
          created_at?: string | null
          description?: string | null
          duration_minutes?: number | null
          id?: string
          is_locked?: boolean | null
          journal_prompt?: string | null
          module_id: string
          order_index?: number
          release_days_after_enrollment?: number | null
          subtitle?: string | null
          title: string
          updated_at?: string | null
          video_url?: string | null
        }
        Update: {
          audio_url?: string | null
          content?: string | null
          cover_image?: string | null
          created_at?: string | null
          description?: string | null
          duration_minutes?: number | null
          id?: string
          is_locked?: boolean | null
          journal_prompt?: string | null
          module_id?: string
          order_index?: number
          release_days_after_enrollment?: number | null
          subtitle?: string | null
          title?: string
          updated_at?: string | null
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
          created_at: string | null
          description: string | null
          id: string
          order_index: number
          title: string
          updated_at: string | null
        }
        Insert: {
          course_id: string
          created_at?: string | null
          description?: string | null
          id?: string
          order_index?: number
          title: string
          updated_at?: string | null
        }
        Update: {
          course_id?: string
          created_at?: string | null
          description?: string | null
          id?: string
          order_index?: number
          title?: string
          updated_at?: string | null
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
          cover_image: string | null
          created_at: string | null
          description: string | null
          id: string
          is_published: boolean
          order_index: number
          pillar_id: string
          title: string
          total_duration_minutes: number | null
          updated_at: string | null
        }
        Insert: {
          cover_image?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_published?: boolean
          order_index?: number
          pillar_id: string
          title: string
          total_duration_minutes?: number | null
          updated_at?: string | null
        }
        Update: {
          cover_image?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_published?: boolean
          order_index?: number
          pillar_id?: string
          title?: string
          total_duration_minutes?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      crm_events: {
        Row: {
          created_at: string | null
          event_data: Json | null
          event_id: string | null
          event_type: string
          id: string
          payload: Json | null
          response: Json | null
          session_id: string | null
          status: string | null
          timestamp: string | null
          user_email: string | null
          user_id: string | null
          user_name: string | null
          webhook_sent: boolean | null
          webhook_sent_at: string | null
        }
        Insert: {
          created_at?: string | null
          event_data?: Json | null
          event_id?: string | null
          event_type: string
          id?: string
          payload?: Json | null
          response?: Json | null
          session_id?: string | null
          status?: string | null
          timestamp?: string | null
          user_email?: string | null
          user_id?: string | null
          user_name?: string | null
          webhook_sent?: boolean | null
          webhook_sent_at?: string | null
        }
        Update: {
          created_at?: string | null
          event_data?: Json | null
          event_id?: string | null
          event_type?: string
          id?: string
          payload?: Json | null
          response?: Json | null
          session_id?: string | null
          status?: string | null
          timestamp?: string | null
          user_email?: string | null
          user_id?: string | null
          user_name?: string | null
          webhook_sent?: boolean | null
          webhook_sent_at?: string | null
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
          content_ids: string[] | null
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
          content_ids?: string[] | null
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
          content_ids?: string[] | null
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
      data_deletion_requests: {
        Row: {
          completed_at: string | null
          confirmation_code: string
          created_at: string | null
          facebook_user_id: string
          id: string
          requested_at: string | null
          status: string
          user_id: string | null
        }
        Insert: {
          completed_at?: string | null
          confirmation_code: string
          created_at?: string | null
          facebook_user_id: string
          id?: string
          requested_at?: string | null
          status?: string
          user_id?: string | null
        }
        Update: {
          completed_at?: string | null
          confirmation_code?: string
          created_at?: string | null
          facebook_user_id?: string
          id?: string
          requested_at?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: []
      }
      digital_deliveries: {
        Row: {
          access_granted: boolean | null
          created_at: string | null
          download_url: string | null
          expires_at: string | null
          id: string
          order_id: string | null
          order_item_id: string | null
          user_id: string | null
        }
        Insert: {
          access_granted?: boolean | null
          created_at?: string | null
          download_url?: string | null
          expires_at?: string | null
          id?: string
          order_id?: string | null
          order_item_id?: string | null
          user_id?: string | null
        }
        Update: {
          access_granted?: boolean | null
          created_at?: string | null
          download_url?: string | null
          expires_at?: string | null
          id?: string
          order_id?: string | null
          order_item_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "digital_deliveries_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "digital_deliveries_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      document_references: {
        Row: {
          category: string
          content: string
          created_at: string | null
          file_name: string
          file_type: string
          folder: string | null
          id: string
          storage_path: string | null
          title: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          category?: string
          content: string
          created_at?: string | null
          file_name: string
          file_type: string
          folder?: string | null
          id?: string
          storage_path?: string | null
          title: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string | null
          file_name?: string
          file_type?: string
          folder?: string | null
          id?: string
          storage_path?: string | null
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      email_queue: {
        Row: {
          created_at: string | null
          error_message: string | null
          from_email: string | null
          html_content: string
          id: string
          max_retries: number | null
          recipient_emails: string[]
          reply_to_email: string | null
          retry_count: number | null
          sent_at: string | null
          status: string
          subject: string
          text_content: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          error_message?: string | null
          from_email?: string | null
          html_content: string
          id?: string
          max_retries?: number | null
          recipient_emails: string[]
          reply_to_email?: string | null
          retry_count?: number | null
          sent_at?: string | null
          status?: string
          subject: string
          text_content?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          error_message?: string | null
          from_email?: string | null
          html_content?: string
          id?: string
          max_retries?: number | null
          recipient_emails?: string[]
          reply_to_email?: string | null
          retry_count?: number | null
          sent_at?: string | null
          status?: string
          subject?: string
          text_content?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      event_customizations: {
        Row: {
          created_at: string | null
          event_id: string
          id: string
          invitation_text: string | null
          prompt_questions: Json | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          event_id: string
          id?: string
          invitation_text?: string | null
          prompt_questions?: Json | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          event_id?: string
          id?: string
          invitation_text?: string | null
          prompt_questions?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_customizations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_reminders: {
        Row: {
          created_at: string | null
          family_event_id: string
          id: string
          is_sent: boolean | null
          reminder_date: string
          sent_at: string | null
        }
        Insert: {
          created_at?: string | null
          family_event_id: string
          id?: string
          is_sent?: boolean | null
          reminder_date: string
          sent_at?: string | null
        }
        Update: {
          created_at?: string | null
          family_event_id?: string
          id?: string
          is_sent?: boolean | null
          reminder_date?: string
          sent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_reminders_family_event_id_fkey"
            columns: ["family_event_id"]
            isOneToOne: false
            referencedRelation: "family_events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          avatar_image: string | null
          background_music: string | null
          cover_image: string | null
          created_at: string | null
          delivery_date: string
          id: string
          is_favorite: boolean | null
          occasion: string
          organizer_address: string | null
          organizer_email: string | null
          organizer_name: string | null
          recipient_names: string
          selected_prompts: string[] | null
          show_cover_on_portal: boolean | null
          status: string
          title: string | null
          user_id: string | null
          video_dimension: string | null
          years_count: string | null
        }
        Insert: {
          avatar_image?: string | null
          background_music?: string | null
          cover_image?: string | null
          created_at?: string | null
          delivery_date: string
          id: string
          is_favorite?: boolean | null
          occasion: string
          organizer_address?: string | null
          organizer_email?: string | null
          organizer_name?: string | null
          recipient_names: string
          selected_prompts?: string[] | null
          show_cover_on_portal?: boolean | null
          status?: string
          title?: string | null
          user_id?: string | null
          video_dimension?: string | null
          years_count?: string | null
        }
        Update: {
          avatar_image?: string | null
          background_music?: string | null
          cover_image?: string | null
          created_at?: string | null
          delivery_date?: string
          id?: string
          is_favorite?: boolean | null
          occasion?: string
          organizer_address?: string | null
          organizer_email?: string | null
          organizer_name?: string | null
          recipient_names?: string
          selected_prompts?: string[] | null
          show_cover_on_portal?: boolean | null
          status?: string
          title?: string | null
          user_id?: string | null
          video_dimension?: string | null
          years_count?: string | null
        }
        Relationships: []
      }
      family_events: {
        Row: {
          color: string | null
          created_at: string | null
          description: string | null
          event_date: string
          event_type: string
          family_member_name: string | null
          id: string
          is_recurring: boolean | null
          recurrence_pattern: string | null
          reminder_days_before: number | null
          reminder_enabled: boolean | null
          title: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          event_date: string
          event_type: string
          family_member_name?: string | null
          id?: string
          is_recurring?: boolean | null
          recurrence_pattern?: string | null
          reminder_days_before?: number | null
          reminder_enabled?: boolean | null
          title: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          event_date?: string
          event_type?: string
          family_member_name?: string | null
          id?: string
          is_recurring?: boolean | null
          recurrence_pattern?: string | null
          reminder_days_before?: number | null
          reminder_enabled?: boolean | null
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      global_stripe_config: {
        Row: {
          created_at: string | null
          id: number
          is_test_mode: boolean | null
          publishable_key: string | null
          secret_key: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: number
          is_test_mode?: boolean | null
          publishable_key?: string | null
          secret_key?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: number
          is_test_mode?: boolean | null
          publishable_key?: string | null
          secret_key?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      gratitude_entries: {
        Row: {
          created_at: string | null
          entry_text: string
          id: string
          is_favorite: boolean | null
          mood: string | null
          tags: string[] | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          entry_text: string
          id?: string
          is_favorite?: boolean | null
          mood?: string | null
          tags?: string[] | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          entry_text?: string
          id?: string
          is_favorite?: boolean | null
          mood?: string | null
          tags?: string[] | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      gratitude_favorites: {
        Row: {
          created_at: string | null
          gratitude_id: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          gratitude_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          gratitude_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gratitude_favorites_gratitude_id_fkey"
            columns: ["gratitude_id"]
            isOneToOne: false
            referencedRelation: "gratitude_library"
            referencedColumns: ["id"]
          },
        ]
      }
      gratitude_library: {
        Row: {
          audio_url: string | null
          category: string
          created_at: string | null
          display_order: number | null
          has_audio: boolean | null
          id: string
          image_url: string | null
          is_active: boolean | null
          lesson_id: string | null
          module_number: number | null
          pillar_id: string | null
          prerequisites: Json | null
          program_day: number | null
          program_id: string | null
          program_week: number | null
          prompt: string
          sequence_order: number | null
          updated_at: string | null
        }
        Insert: {
          audio_url?: string | null
          category: string
          created_at?: string | null
          display_order?: number | null
          has_audio?: boolean | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          lesson_id?: string | null
          module_number?: number | null
          pillar_id?: string | null
          prerequisites?: Json | null
          program_day?: number | null
          program_id?: string | null
          program_week?: number | null
          prompt: string
          sequence_order?: number | null
          updated_at?: string | null
        }
        Update: {
          audio_url?: string | null
          category?: string
          created_at?: string | null
          display_order?: number | null
          has_audio?: boolean | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          lesson_id?: string | null
          module_number?: number | null
          pillar_id?: string | null
          prerequisites?: Json | null
          program_day?: number | null
          program_id?: string | null
          program_week?: number | null
          prompt?: string
          sequence_order?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gratitude_library_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gratitude_library_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      habit_completions: {
        Row: {
          completed_date: string
          created_at: string
          habit_id: string
          id: string
          notes: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_date?: string
          created_at?: string
          habit_id: string
          id?: string
          notes?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_date?: string
          created_at?: string
          habit_id?: string
          id?: string
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "habit_completions_habit_id_fkey"
            columns: ["habit_id"]
            isOneToOne: false
            referencedRelation: "habits"
            referencedColumns: ["id"]
          },
        ]
      }
      habits: {
        Row: {
          category: string | null
          color: string | null
          created_at: string | null
          current_streak: number | null
          description: string | null
          frequency: string
          icon: string | null
          id: string
          is_active: boolean | null
          longest_streak: number | null
          pillar_id: string | null
          reminder_enabled: boolean | null
          reminder_time: string | null
          target_count: number | null
          title: string
          total_completions: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          category?: string | null
          color?: string | null
          created_at?: string | null
          current_streak?: number | null
          description?: string | null
          frequency?: string
          icon?: string | null
          id?: string
          is_active?: boolean | null
          longest_streak?: number | null
          pillar_id?: string | null
          reminder_enabled?: boolean | null
          reminder_time?: string | null
          target_count?: number | null
          title: string
          total_completions?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          category?: string | null
          color?: string | null
          created_at?: string | null
          current_streak?: number | null
          description?: string | null
          frequency?: string
          icon?: string | null
          id?: string
          is_active?: boolean | null
          longest_streak?: number | null
          pillar_id?: string | null
          reminder_enabled?: boolean | null
          reminder_time?: string | null
          target_count?: number | null
          title?: string
          total_completions?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "habits_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      integrations: {
        Row: {
          api_key: string | null
          api_url: string | null
          config_data: Json | null
          created_at: string | null
          id: string
          integration_name: string
          is_enabled: boolean | null
          updated_at: string | null
          webhook_url: string | null
        }
        Insert: {
          api_key?: string | null
          api_url?: string | null
          config_data?: Json | null
          created_at?: string | null
          id?: string
          integration_name: string
          is_enabled?: boolean | null
          updated_at?: string | null
          webhook_url?: string | null
        }
        Update: {
          api_key?: string | null
          api_url?: string | null
          config_data?: Json | null
          created_at?: string | null
          id?: string
          integration_name?: string
          is_enabled?: boolean | null
          updated_at?: string | null
          webhook_url?: string | null
        }
        Relationships: []
      }
      invitees: {
        Row: {
          created_at: string | null
          email: string | null
          event_id: string
          id: string
          invitation_token: string | null
          invited_at: string | null
          metadata: Json | null
          name: string | null
          phone: string | null
          rsvp_at: string | null
          status: string
          submitted_at: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          event_id: string
          id?: string
          invitation_token?: string | null
          invited_at?: string | null
          metadata?: Json | null
          name?: string | null
          phone?: string | null
          rsvp_at?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          event_id?: string
          id?: string
          invitation_token?: string | null
          invited_at?: string | null
          metadata?: Json | null
          name?: string | null
          phone?: string | null
          rsvp_at?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invitees_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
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
      lesson_quizzes: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_required: boolean
          lesson_id: string
          max_attempts: number | null
          order_index: number
          passing_score: number
          time_limit_minutes: number | null
          title: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_required?: boolean
          lesson_id: string
          max_attempts?: number | null
          order_index?: number
          passing_score?: number
          time_limit_minutes?: number | null
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_required?: boolean
          lesson_id?: string
          max_attempts?: number | null
          order_index?: number
          passing_score?: number
          time_limit_minutes?: number | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lesson_quizzes_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_schedules: {
        Row: {
          created_at: string | null
          days_after_enrollment: number | null
          id: string
          lesson_id: string
          prerequisite_lesson_id: string | null
          unlock_date: string | null
          unlock_type: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          days_after_enrollment?: number | null
          id?: string
          lesson_id: string
          prerequisite_lesson_id?: string | null
          unlock_date?: string | null
          unlock_type: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          days_after_enrollment?: number | null
          id?: string
          lesson_id?: string
          prerequisite_lesson_id?: string | null
          unlock_date?: string | null
          unlock_type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lesson_schedules_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: true
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_schedules_prerequisite_lesson_id_fkey"
            columns: ["prerequisite_lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_tasks: {
        Row: {
          content: string | null
          created_at: string | null
          description: string | null
          id: string
          lesson_id: string
          order_index: number
          task_type: string
          title: string
        }
        Insert: {
          content?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          lesson_id: string
          order_index?: number
          task_type: string
          title: string
        }
        Update: {
          content?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          lesson_id?: string
          order_index?: number
          task_type?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_tasks_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      master_agent_sections: {
        Row: {
          created_at: string | null
          display_order: number
          id: string
          section_content: string
          section_key: string
          section_title: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          display_order?: number
          id?: string
          section_content: string
          section_key: string
          section_title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          display_order?: number
          id?: string
          section_content?: string
          section_key?: string
          section_title?: string
          updated_at?: string | null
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
          uploaded_by: string | null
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
          uploaded_by?: string | null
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
          uploaded_by?: string | null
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
      meditation_favorites: {
        Row: {
          created_at: string | null
          id: string
          meditation_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          meditation_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          meditation_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meditation_favorites_meditation_id_fkey"
            columns: ["meditation_id"]
            isOneToOne: false
            referencedRelation: "meditation_library"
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
          has_audio: boolean | null
          id: string
          image_url: string | null
          is_active: boolean | null
          lesson_id: string | null
          module_number: number | null
          pillar_id: string | null
          prerequisites: Json | null
          program_day: number | null
          program_id: string | null
          program_week: number | null
          sequence_order: number | null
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
          has_audio?: boolean | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          lesson_id?: string | null
          module_number?: number | null
          pillar_id?: string | null
          prerequisites?: Json | null
          program_day?: number | null
          program_id?: string | null
          program_week?: number | null
          sequence_order?: number | null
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
          has_audio?: boolean | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          lesson_id?: string | null
          module_number?: number | null
          pillar_id?: string | null
          prerequisites?: Json | null
          program_day?: number | null
          program_id?: string | null
          program_week?: number | null
          sequence_order?: number | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meditation_library_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meditation_library_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      module_completions: {
        Row: {
          completed_at: string | null
          completion_source: string
          content_id: string
          content_type: string
          created_at: string | null
          day_number: number | null
          enrollment_id: string
          id: string
          metadata: Json | null
          module_number: number
          noem_session_id: string | null
          notes: string | null
          program_id: string
          rating: number | null
          session_duration: number | null
          user_id: string
          week_number: number | null
        }
        Insert: {
          completed_at?: string | null
          completion_source?: string
          content_id: string
          content_type: string
          created_at?: string | null
          day_number?: number | null
          enrollment_id: string
          id?: string
          metadata?: Json | null
          module_number: number
          noem_session_id?: string | null
          notes?: string | null
          program_id: string
          rating?: number | null
          session_duration?: number | null
          user_id: string
          week_number?: number | null
        }
        Update: {
          completed_at?: string | null
          completion_source?: string
          content_id?: string
          content_type?: string
          created_at?: string | null
          day_number?: number | null
          enrollment_id?: string
          id?: string
          metadata?: Json | null
          module_number?: number
          noem_session_id?: string | null
          notes?: string | null
          program_id?: string
          rating?: number | null
          session_duration?: number | null
          user_id?: string
          week_number?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "module_completions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "program_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "module_completions_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      noem_agents: {
        Row: {
          agent_id: string
          agent_name: string
          created_at: string | null
          id: string
          is_active: boolean
          pillar_id: string
          pillar_name: string
          updated_at: string | null
          webhook_url: string | null
        }
        Insert: {
          agent_id: string
          agent_name: string
          created_at?: string | null
          id?: string
          is_active?: boolean
          pillar_id: string
          pillar_name: string
          updated_at?: string | null
          webhook_url?: string | null
        }
        Update: {
          agent_id?: string
          agent_name?: string
          created_at?: string | null
          id?: string
          is_active?: boolean
          pillar_id?: string
          pillar_name?: string
          updated_at?: string | null
          webhook_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "noem_agents_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: true
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      noem_ai_webhook_logs: {
        Row: {
          created_at: string | null
          error_message: string | null
          execution_time_ms: number | null
          id: string
          request_payload: Json | null
          response_payload: Json | null
          status_code: number | null
          success: boolean | null
          user_id: string | null
          webhook_id: string | null
        }
        Insert: {
          created_at?: string | null
          error_message?: string | null
          execution_time_ms?: number | null
          id?: string
          request_payload?: Json | null
          response_payload?: Json | null
          status_code?: number | null
          success?: boolean | null
          user_id?: string | null
          webhook_id?: string | null
        }
        Update: {
          created_at?: string | null
          error_message?: string | null
          execution_time_ms?: number | null
          id?: string
          request_payload?: Json | null
          response_payload?: Json | null
          status_code?: number | null
          success?: boolean | null
          user_id?: string | null
          webhook_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "noem_ai_webhook_logs_webhook_id_fkey"
            columns: ["webhook_id"]
            isOneToOne: false
            referencedRelation: "noem_ai_webhooks"
            referencedColumns: ["id"]
          },
        ]
      }
      noem_ai_webhooks: {
        Row: {
          created_at: string | null
          data_properties: Json | null
          description: string | null
          endpoint_url: string
          events: string[] | null
          headers: Json | null
          hide_function_log: boolean | null
          id: string
          is_active: boolean | null
          method: string
          name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          data_properties?: Json | null
          description?: string | null
          endpoint_url: string
          events?: string[] | null
          headers?: Json | null
          hide_function_log?: boolean | null
          id?: string
          is_active?: boolean | null
          method?: string
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          data_properties?: Json | null
          description?: string | null
          endpoint_url?: string
          events?: string[] | null
          headers?: Json | null
          hide_function_log?: boolean | null
          id?: string
          is_active?: boolean | null
          method?: string
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      noem_chat_sessions: {
        Row: {
          agent_id: string
          created_at: string | null
          id: string
          messages: Json
          pillar_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          agent_id: string
          created_at?: string | null
          id?: string
          messages?: Json
          pillar_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          agent_id?: string
          created_at?: string | null
          id?: string
          messages?: Json
          pillar_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "noem_chat_sessions_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      noem_instructions_log: {
        Row: {
          accepted: boolean
          created_at: string | null
          id: string
          instruction_type: string
          payload: Json
          reason: string | null
          result: Json | null
          user_id: string
        }
        Insert: {
          accepted?: boolean
          created_at?: string | null
          id?: string
          instruction_type: string
          payload: Json
          reason?: string | null
          result?: Json | null
          user_id: string
        }
        Update: {
          accepted?: boolean
          created_at?: string | null
          id?: string
          instruction_type?: string
          payload?: Json
          reason?: string | null
          result?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      oauth_access_tokens: {
        Row: {
          client_id: string
          created_at: string | null
          expires_at: string
          id: string
          revoked: boolean | null
          revoked_at: string | null
          scope: string
          token: string
          user_id: string
        }
        Insert: {
          client_id: string
          created_at?: string | null
          expires_at: string
          id?: string
          revoked?: boolean | null
          revoked_at?: string | null
          scope: string
          token: string
          user_id: string
        }
        Update: {
          client_id?: string
          created_at?: string | null
          expires_at?: string
          id?: string
          revoked?: boolean | null
          revoked_at?: string | null
          scope?: string
          token?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "oauth_access_tokens_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "oauth_clients"
            referencedColumns: ["client_id"]
          },
        ]
      }
      oauth_authorization_codes: {
        Row: {
          client_id: string
          code: string
          code_challenge: string | null
          code_challenge_method: string | null
          created_at: string | null
          expires_at: string
          id: string
          redirect_uri: string
          scope: string
          used: boolean | null
          used_at: string | null
          user_id: string
        }
        Insert: {
          client_id: string
          code: string
          code_challenge?: string | null
          code_challenge_method?: string | null
          created_at?: string | null
          expires_at: string
          id?: string
          redirect_uri: string
          scope: string
          used?: boolean | null
          used_at?: string | null
          user_id: string
        }
        Update: {
          client_id?: string
          code?: string
          code_challenge?: string | null
          code_challenge_method?: string | null
          created_at?: string | null
          expires_at?: string
          id?: string
          redirect_uri?: string
          scope?: string
          used?: boolean | null
          used_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "oauth_authorization_codes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "oauth_clients"
            referencedColumns: ["client_id"]
          },
        ]
      }
      oauth_clients: {
        Row: {
          allowed_scopes: string[] | null
          client_id: string
          client_secret: string
          created_at: string | null
          created_by: string | null
          description: string | null
          icon_url: string | null
          id: string
          is_active: boolean | null
          name: string
          redirect_uris: string[]
          updated_at: string | null
          website_url: string | null
        }
        Insert: {
          allowed_scopes?: string[] | null
          client_id: string
          client_secret: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          icon_url?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          redirect_uris: string[]
          updated_at?: string | null
          website_url?: string | null
        }
        Update: {
          allowed_scopes?: string[] | null
          client_id?: string
          client_secret?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          icon_url?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          redirect_uris?: string[]
          updated_at?: string | null
          website_url?: string | null
        }
        Relationships: []
      }
      oauth_refresh_tokens: {
        Row: {
          access_token_id: string | null
          client_id: string
          created_at: string | null
          expires_at: string
          id: string
          revoked: boolean | null
          revoked_at: string | null
          scope: string
          token: string
          user_id: string
        }
        Insert: {
          access_token_id?: string | null
          client_id: string
          created_at?: string | null
          expires_at: string
          id?: string
          revoked?: boolean | null
          revoked_at?: string | null
          scope: string
          token: string
          user_id: string
        }
        Update: {
          access_token_id?: string | null
          client_id?: string
          created_at?: string | null
          expires_at?: string
          id?: string
          revoked?: boolean | null
          revoked_at?: string | null
          scope?: string
          token?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "oauth_refresh_tokens_access_token_id_fkey"
            columns: ["access_token_id"]
            isOneToOne: false
            referencedRelation: "oauth_access_tokens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "oauth_refresh_tokens_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "oauth_clients"
            referencedColumns: ["client_id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string | null
          id: string
          order_id: string | null
          product_id: string | null
          product_name: string
          quantity: number
          total_price: number
          unit_price: number
          variation_id: string | null
          variation_name: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          order_id?: string | null
          product_id?: string | null
          product_name: string
          quantity: number
          total_price: number
          unit_price: number
          variation_id?: string | null
          variation_name?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          order_id?: string | null
          product_id?: string | null
          product_name?: string
          quantity?: number
          total_price?: number
          unit_price?: number
          variation_id?: string | null
          variation_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variation_id_fkey"
            columns: ["variation_id"]
            isOneToOne: false
            referencedRelation: "product_variations"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          billing_address: Json | null
          coupon_code: string | null
          created_at: string | null
          currency: string | null
          discount_amount: number | null
          id: string
          metadata: Json | null
          order_number: string
          shipping_address: Json | null
          status: string | null
          stripe_payment_intent_id: string | null
          stripe_session_id: string | null
          subtotal: number
          tax_amount: number | null
          total_amount: number
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          billing_address?: Json | null
          coupon_code?: string | null
          created_at?: string | null
          currency?: string | null
          discount_amount?: number | null
          id?: string
          metadata?: Json | null
          order_number: string
          shipping_address?: Json | null
          status?: string | null
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          subtotal: number
          tax_amount?: number | null
          total_amount: number
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          billing_address?: Json | null
          coupon_code?: string | null
          created_at?: string | null
          currency?: string | null
          discount_amount?: number | null
          id?: string
          metadata?: Json | null
          order_number?: string
          shipping_address?: Json | null
          status?: string | null
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          subtotal?: number
          tax_amount?: number | null
          total_amount?: number
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      pillar_agent_sections: {
        Row: {
          agent_id: string
          created_at: string | null
          display_order: number | null
          id: string
          section_content: string | null
          section_key: string
          section_title: string
          updated_at: string | null
        }
        Insert: {
          agent_id: string
          created_at?: string | null
          display_order?: number | null
          id?: string
          section_content?: string | null
          section_key: string
          section_title: string
          updated_at?: string | null
        }
        Update: {
          agent_id?: string
          created_at?: string | null
          display_order?: number | null
          id?: string
          section_content?: string | null
          section_key?: string
          section_title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pillar_agent_sections_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "pillar_agents"
            referencedColumns: ["id"]
          },
        ]
      }
      pillar_agents: {
        Row: {
          agent_description: string | null
          agent_name: string | null
          created_at: string | null
          created_by: string | null
          id: string
          is_active: boolean | null
          pillar_id: string
          updated_at: string | null
        }
        Insert: {
          agent_description?: string | null
          agent_name?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          pillar_id: string
          updated_at?: string | null
        }
        Update: {
          agent_description?: string | null
          agent_name?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          pillar_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pillar_agents_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: true
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      pillar_progress: {
        Row: {
          completed_activities: number
          created_at: string | null
          id: string
          last_activity_date: string | null
          pillar_id: string
          pillar_name: string
          progress_percentage: number
          total_activities: number
          updated_at: string | null
          user_id: string
        }
        Insert: {
          completed_activities?: number
          created_at?: string | null
          id?: string
          last_activity_date?: string | null
          pillar_id: string
          pillar_name: string
          progress_percentage?: number
          total_activities?: number
          updated_at?: string | null
          user_id: string
        }
        Update: {
          completed_activities?: number
          created_at?: string | null
          id?: string
          last_activity_date?: string | null
          pillar_id?: string
          pillar_name?: string
          progress_percentage?: number
          total_activities?: number
          updated_at?: string | null
          user_id?: string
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
      pricing_plans: {
        Row: {
          billing_interval: string | null
          created_at: string | null
          currency: string | null
          features: Json | null
          id: string
          is_active: boolean | null
          plan_type: string
          price: number
          stripe_price_id: string | null
          updated_at: string | null
        }
        Insert: {
          billing_interval?: string | null
          created_at?: string | null
          currency?: string | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          plan_type: string
          price: number
          stripe_price_id?: string | null
          updated_at?: string | null
        }
        Update: {
          billing_interval?: string | null
          created_at?: string | null
          currency?: string | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          plan_type?: string
          price?: number
          stripe_price_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      product_variations: {
        Row: {
          created_at: string | null
          id: string
          inventory_count: number | null
          is_active: boolean | null
          name: string
          price_modifier: number | null
          product_id: string | null
          sku: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          inventory_count?: number | null
          is_active?: boolean | null
          name: string
          price_modifier?: number | null
          product_id?: string | null
          sku?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          inventory_count?: number | null
          is_active?: boolean | null
          name?: string
          price_modifier?: number | null
          product_id?: string | null
          sku?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_variations_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          base_price: number
          created_at: string | null
          currency: string | null
          description: string | null
          id: string
          inventory_count: number | null
          is_active: boolean | null
          metadata: Json | null
          name: string
          stripe_product_id: string | null
          type: string
          updated_at: string | null
        }
        Insert: {
          base_price: number
          created_at?: string | null
          currency?: string | null
          description?: string | null
          id?: string
          inventory_count?: number | null
          is_active?: boolean | null
          metadata?: Json | null
          name: string
          stripe_product_id?: string | null
          type?: string
          updated_at?: string | null
        }
        Update: {
          base_price?: number
          created_at?: string | null
          currency?: string | null
          description?: string | null
          id?: string
          inventory_count?: number | null
          is_active?: boolean | null
          metadata?: Json | null
          name?: string
          stripe_product_id?: string | null
          type?: string
          updated_at?: string | null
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
          email_bounce_reason: string | null
          email_bounced: boolean | null
          email_unsubscribed: boolean | null
          email_unsubscribed_at: string | null
          full_name: string | null
          id: string
          is_super_admin: boolean | null
          last_email_engagement: string | null
          metadata: Json | null
          onboarding_completed: boolean | null
          phone: string | null
          plan: string
          role: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          subscription_status: string | null
          subscription_type: string | null
          tts_preferences: Json | null
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          birthday?: string | null
          created_at?: string | null
          crm_lead_id?: string | null
          email?: string | null
          email_bounce_reason?: string | null
          email_bounced?: boolean | null
          email_unsubscribed?: boolean | null
          email_unsubscribed_at?: string | null
          full_name?: string | null
          id: string
          is_super_admin?: boolean | null
          last_email_engagement?: string | null
          metadata?: Json | null
          onboarding_completed?: boolean | null
          phone?: string | null
          plan?: string
          role?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscription_status?: string | null
          subscription_type?: string | null
          tts_preferences?: Json | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          birthday?: string | null
          created_at?: string | null
          crm_lead_id?: string | null
          email?: string | null
          email_bounce_reason?: string | null
          email_bounced?: boolean | null
          email_unsubscribed?: boolean | null
          email_unsubscribed_at?: string | null
          full_name?: string | null
          id?: string
          is_super_admin?: boolean | null
          last_email_engagement?: string | null
          metadata?: Json | null
          onboarding_completed?: boolean | null
          phone?: string | null
          plan?: string
          role?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscription_status?: string | null
          subscription_type?: string | null
          tts_preferences?: Json | null
          updated_at?: string | null
        }
        Relationships: []
      }
      program_enrollments: {
        Row: {
          completion_percentage: number | null
          created_at: string | null
          current_day: number | null
          current_module: number | null
          current_week: number | null
          enrolled_at: string | null
          id: string
          last_activity_date: string | null
          metadata: Json | null
          program_id: string
          status: string
          target_completion_date: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          completion_percentage?: number | null
          created_at?: string | null
          current_day?: number | null
          current_module?: number | null
          current_week?: number | null
          enrolled_at?: string | null
          id?: string
          last_activity_date?: string | null
          metadata?: Json | null
          program_id: string
          status?: string
          target_completion_date?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          completion_percentage?: number | null
          created_at?: string | null
          current_day?: number | null
          current_module?: number | null
          current_week?: number | null
          enrolled_at?: string | null
          id?: string
          last_activity_date?: string | null
          metadata?: Json | null
          program_id?: string
          status?: string
          target_completion_date?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_enrollments_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      programs: {
        Row: {
          auto_enroll_on_signup: boolean
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean
          metadata: Json | null
          name: string
          program_type: string
          slug: string
          total_modules: number
          total_weeks: number
          updated_at: string | null
        }
        Insert: {
          auto_enroll_on_signup?: boolean
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          metadata?: Json | null
          name: string
          program_type?: string
          slug: string
          total_modules?: number
          total_weeks?: number
          updated_at?: string | null
        }
        Update: {
          auto_enroll_on_signup?: boolean
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          metadata?: Json | null
          name?: string
          program_type?: string
          slug?: string
          total_modules?: number
          total_weeks?: number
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
          image_url: string | null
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
          image_url?: string | null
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
          image_url?: string | null
          is_active?: boolean | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      quiz_answers: {
        Row: {
          answer_text: string
          created_at: string | null
          id: string
          is_correct: boolean
          order_index: number
          question_id: string
        }
        Insert: {
          answer_text: string
          created_at?: string | null
          id?: string
          is_correct?: boolean
          order_index?: number
          question_id: string
        }
        Update: {
          answer_text?: string
          created_at?: string | null
          id?: string
          is_correct?: boolean
          order_index?: number
          question_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "quiz_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_attempts: {
        Row: {
          answers: Json | null
          completed_at: string | null
          id: string
          passed: boolean
          quiz_id: string
          score: number
          started_at: string | null
          time_taken_seconds: number | null
          total_points: number
          user_id: string
        }
        Insert: {
          answers?: Json | null
          completed_at?: string | null
          id?: string
          passed: boolean
          quiz_id: string
          score: number
          started_at?: string | null
          time_taken_seconds?: number | null
          total_points: number
          user_id: string
        }
        Update: {
          answers?: Json | null
          completed_at?: string | null
          id?: string
          passed?: boolean
          quiz_id?: string
          score?: number
          started_at?: string | null
          time_taken_seconds?: number | null
          total_points?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "lesson_quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_questions: {
        Row: {
          created_at: string | null
          explanation: string | null
          id: string
          order_index: number
          points: number
          question_text: string
          question_type: string
          quiz_id: string
        }
        Insert: {
          created_at?: string | null
          explanation?: string | null
          id?: string
          order_index?: number
          points?: number
          question_text: string
          question_type: string
          quiz_id: string
        }
        Update: {
          created_at?: string | null
          explanation?: string | null
          id?: string
          order_index?: number
          points?: number
          question_text?: string
          question_type?: string
          quiz_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "lesson_quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      role_change_audit: {
        Row: {
          changed_by: string
          created_at: string | null
          id: string
          new_role: Database["public"]["Enums"]["user_role"]
          old_role: Database["public"]["Enums"]["user_role"] | null
          reason: string | null
          user_id: string
        }
        Insert: {
          changed_by: string
          created_at?: string | null
          id?: string
          new_role: Database["public"]["Enums"]["user_role"]
          old_role?: Database["public"]["Enums"]["user_role"] | null
          reason?: string | null
          user_id: string
        }
        Update: {
          changed_by?: string
          created_at?: string | null
          id?: string
          new_role?: Database["public"]["Enums"]["user_role"]
          old_role?: Database["public"]["Enums"]["user_role"] | null
          reason?: string | null
          user_id?: string
        }
        Relationships: []
      }
      shorts_library: {
        Row: {
          author: string | null
          category: string | null
          created_at: string | null
          display_order: number
          duration: string | null
          id: string
          image_url: string | null
          is_active: boolean
          message: string | null
          title: string | null
          type: string
          updated_at: string | null
          video_url: string | null
        }
        Insert: {
          author?: string | null
          category?: string | null
          created_at?: string | null
          display_order?: number
          duration?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          message?: string | null
          title?: string | null
          type?: string
          updated_at?: string | null
          video_url?: string | null
        }
        Update: {
          author?: string | null
          category?: string | null
          created_at?: string | null
          display_order?: number
          duration?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          message?: string | null
          title?: string | null
          type?: string
          updated_at?: string | null
          video_url?: string | null
        }
        Relationships: []
      }
      site_customization: {
        Row: {
          accent_color: string | null
          background_color: string | null
          border_color: string | null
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
          text_color: string | null
          updated_at: string | null
        }
        Insert: {
          accent_color?: string | null
          background_color?: string | null
          border_color?: string | null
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
          text_color?: string | null
          updated_at?: string | null
        }
        Update: {
          accent_color?: string | null
          background_color?: string | null
          border_color?: string | null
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
          text_color?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          created_at: string | null
          id: string
          key: string
          updated_at: string | null
          value: Json
        }
        Insert: {
          created_at?: string | null
          id?: string
          key: string
          updated_at?: string | null
          value: Json
        }
        Update: {
          created_at?: string | null
          id?: string
          key?: string
          updated_at?: string | null
          value?: Json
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
      support_tickets: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          priority: string | null
          status: string | null
          title: string
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          priority?: string | null
          status?: string | null
          title: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          priority?: string | null
          status?: string | null
          title?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      upsell_products: {
        Row: {
          created_at: string | null
          description: string | null
          display_order: number | null
          id: string
          image_url: string | null
          is_active: boolean | null
          name: string
          price: number
          product_type: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name: string
          price: number
          product_type: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name?: string
          price?: number
          product_type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      user_backups: {
        Row: {
          created_at: string
          data: Json | null
          encrypted: boolean
          id: string
          provider: string
          size: number
          storage_path: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          data?: Json | null
          encrypted?: boolean
          id?: string
          provider?: string
          size?: number
          storage_path?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          data?: Json | null
          encrypted?: boolean
          id?: string
          provider?: string
          size?: number
          storage_path?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_content_interactions: {
        Row: {
          content_id: string
          content_type: string
          created_at: string | null
          id: string
          interaction_type: string
          user_id: string
        }
        Insert: {
          content_id: string
          content_type: string
          created_at?: string | null
          id?: string
          interaction_type: string
          user_id: string
        }
        Update: {
          content_id?: string
          content_type?: string
          created_at?: string | null
          id?: string
          interaction_type?: string
          user_id?: string
        }
        Relationships: []
      }
      user_course_enrollments: {
        Row: {
          completed_at: string | null
          course_id: string
          enrolled_at: string | null
          id: string
          last_accessed_at: string | null
          progress_percentage: number
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          course_id: string
          enrolled_at?: string | null
          id?: string
          last_accessed_at?: string | null
          progress_percentage?: number
          user_id: string
        }
        Update: {
          completed_at?: string | null
          course_id?: string
          enrolled_at?: string | null
          id?: string
          last_accessed_at?: string | null
          progress_percentage?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_course_enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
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
      user_lesson_progress: {
        Row: {
          completed: boolean | null
          completed_at: string | null
          completed_tasks: number | null
          created_at: string | null
          id: string
          last_watched_position: number | null
          lesson_id: string
          total_tasks: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          completed?: boolean | null
          completed_at?: string | null
          completed_tasks?: number | null
          created_at?: string | null
          id?: string
          last_watched_position?: number | null
          lesson_id: string
          total_tasks?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          completed?: boolean | null
          completed_at?: string | null
          completed_tasks?: number | null
          created_at?: string | null
          id?: string
          last_watched_position?: number | null
          lesson_id?: string
          total_tasks?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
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
      user_quiz_attempts: {
        Row: {
          answers_json: Json | null
          attempt_number: number
          created_at: string | null
          id: string
          passed: boolean
          quiz_id: string
          score: number
          time_taken_seconds: number | null
          total_points: number
          user_id: string
        }
        Insert: {
          answers_json?: Json | null
          attempt_number?: number
          created_at?: string | null
          id?: string
          passed?: boolean
          quiz_id: string
          score: number
          time_taken_seconds?: number | null
          total_points: number
          user_id: string
        }
        Update: {
          answers_json?: Json | null
          attempt_number?: number
          created_at?: string | null
          id?: string
          passed?: boolean
          quiz_id?: string
          score?: number
          time_taken_seconds?: number | null
          total_points?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_quiz_attempts_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "lesson_quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_reminders: {
        Row: {
          created_at: string | null
          id: string
          is_sent: boolean | null
          reminder_text: string
          scheduled_for: string
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_sent?: boolean | null
          reminder_text: string
          scheduled_for: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_sent?: boolean | null
          reminder_text?: string
          scheduled_for?: string
          user_id?: string | null
        }
        Relationships: []
      }
      user_token_usage: {
        Row: {
          created_at: string | null
          id: string
          last_reset_date: string
          last_reset_month: string
          tokens_used_month: number
          tokens_used_today: number
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          last_reset_date?: string
          last_reset_month?: string
          tokens_used_month?: number
          tokens_used_today?: number
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          last_reset_date?: string
          last_reset_month?: string
          tokens_used_month?: number
          tokens_used_today?: number
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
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
          lesson_id: string | null
          pillar_id: string | null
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
          lesson_id?: string | null
          pillar_id?: string | null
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
          lesson_id?: string | null
          pillar_id?: string | null
          title?: string
          updated_at?: string | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visualization_library_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      webhooks: {
        Row: {
          created_at: string | null
          events: string[] | null
          id: string
          is_active: boolean | null
          name: string
          secret: string
          updated_at: string | null
          url: string
        }
        Insert: {
          created_at?: string | null
          events?: string[] | null
          id?: string
          is_active?: boolean | null
          name: string
          secret: string
          updated_at?: string | null
          url: string
        }
        Update: {
          created_at?: string | null
          events?: string[] | null
          id?: string
          is_active?: boolean | null
          name?: string
          secret?: string
          updated_at?: string | null
          url?: string
        }
        Relationships: []
      }
    }
    Views: {
      content_library: {
        Row: {
          audio_url: string | null
          category: string | null
          created_at: string | null
          description: string | null
          display_order: number | null
          duration: string | null
          has_audio: boolean | null
          id: string | null
          image_url: string | null
          is_active: boolean | null
          module_number: number | null
          prerequisites: Json | null
          program_day: number | null
          program_id: string | null
          program_week: number | null
          sequence_order: number | null
          title: string | null
          type: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      cleanup_expired_oauth_data: { Args: never; Returns: undefined }
      has_role_level: {
        Args: {
          required_role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Returns: boolean
      }
      increment_coupon_usage: {
        Args: { coupon_id_arg: string }
        Returns: undefined
      }
      is_admin:
        | { Args: { user_id: string }; Returns: boolean }
        | { Args: never; Returns: boolean }
      reset_daily_tokens: { Args: never; Returns: undefined }
      reset_monthly_tokens: { Args: never; Returns: undefined }
    }
    Enums: {
      user_role: "user" | "premium" | "admin" | "owner" | "superadmin"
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
      user_role: ["user", "premium", "admin", "owner", "superadmin"],
    },
  },
} as const
