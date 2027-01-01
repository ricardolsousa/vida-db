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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      accounts: {
        Row: {
          archived_at: string | null
          created_at: string
          credit_limit: number | null
          household_id: string
          id: string
          institution: string | null
          last4: string | null
          name: string
          opening_balance: number
          sort_order: number
          statement_day: number | null
          type: Database["public"]["Enums"]["account_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          credit_limit?: number | null
          household_id: string
          id?: string
          institution?: string | null
          last4?: string | null
          name: string
          opening_balance?: number
          sort_order?: number
          statement_day?: number | null
          type: Database["public"]["Enums"]["account_type"]
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          credit_limit?: number | null
          household_id?: string
          id?: string
          institution?: string | null
          last4?: string | null
          name?: string
          opening_balance?: number
          sort_order?: number
          statement_day?: number | null
          type?: Database["public"]["Enums"]["account_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounts_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      budgets: {
        Row: {
          amount: number
          category_id: string
          created_at: string
          ends_on: string | null
          household_id: string
          id: string
          starts_on: string
          updated_at: string
          warn_at_pct: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          category_id: string
          created_at?: string
          ends_on?: string | null
          household_id: string
          id?: string
          starts_on?: string
          updated_at?: string
          warn_at_pct?: number
        }
        Update: {
          amount?: number
          category_id?: string
          created_at?: string
          ends_on?: string | null
          household_id?: string
          id?: string
          starts_on?: string
          updated_at?: string
          warn_at_pct?: number
        }
        Relationships: [
          {
            foreignKeyName: "budgets_category_id_household_id_fkey"
            columns: ["category_id", "household_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "budgets_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          archived_at: string | null
          created_at: string
          entity_kind: Database["public"]["Enums"]["entity_kind"] | null
          household_id: string
          icon: string | null
          id: string
          kind: Database["public"]["Enums"]["category_kind"]
          name: string
          parent_id: string | null
          sort_order: number
          tone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          entity_kind?: Database["public"]["Enums"]["entity_kind"] | null
          household_id: string
          icon?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["category_kind"]
          name: string
          parent_id?: string | null
          sort_order?: number
          tone?: string | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          entity_kind?: Database["public"]["Enums"]["entity_kind"] | null
          household_id?: string
          icon?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["category_kind"]
          name?: string
          parent_id?: string | null
          sort_order?: number
          tone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "categories_parent_id_household_id_fkey"
            columns: ["parent_id", "household_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id", "household_id"]
          },
        ]
      }
      debt_payments: {
        Row: {
          amount: number
          created_at: string
          debt_id: string
          household_id: string
          id: string
          paid_on: string
          transaction_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          debt_id: string
          household_id: string
          id?: string
          paid_on?: string
          transaction_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          debt_id?: string
          household_id?: string
          id?: string
          paid_on?: string
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "debt_payments_debt_id_household_id_fkey"
            columns: ["debt_id", "household_id"]
            isOneToOne: false
            referencedRelation: "debts"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "debt_payments_debt_id_household_id_fkey"
            columns: ["debt_id", "household_id"]
            isOneToOne: false
            referencedRelation: "v_debt_balance"
            referencedColumns: ["debt_id", "household_id"]
          },
          {
            foreignKeyName: "debt_payments_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debt_payments_transaction_id_household_id_fkey"
            columns: ["transaction_id", "household_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id", "household_id"]
          },
        ]
      }
      debts: {
        Row: {
          counterparty: string
          created_at: string
          direction: Database["public"]["Enums"]["debt_direction"]
          due_day: number | null
          household_id: string
          id: string
          installment_amount: number | null
          installments_total: number | null
          interest_rate: number | null
          notes: string | null
          principal: number
          settled_at: string | null
          started_on: string | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          counterparty: string
          created_at?: string
          direction: Database["public"]["Enums"]["debt_direction"]
          due_day?: number | null
          household_id: string
          id?: string
          installment_amount?: number | null
          installments_total?: number | null
          interest_rate?: number | null
          notes?: string | null
          principal: number
          settled_at?: string | null
          started_on?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          counterparty?: string
          created_at?: string
          direction?: Database["public"]["Enums"]["debt_direction"]
          due_day?: number | null
          household_id?: string
          id?: string
          installment_amount?: number | null
          installments_total?: number | null
          interest_rate?: number | null
          notes?: string | null
          principal?: number
          settled_at?: string | null
          started_on?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "debts_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          created_at: string
          created_by: string | null
          entity_id: string | null
          expires_on: string | null
          household_id: string
          id: string
          issued_on: string | null
          kind: Database["public"]["Enums"]["document_kind"]
          mime_type: string | null
          notes: string | null
          remind_days_before: number
          size_bytes: number | null
          storage_path: string
          tags: string[]
          title: string
          transaction_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          entity_id?: string | null
          expires_on?: string | null
          household_id: string
          id?: string
          issued_on?: string | null
          kind?: Database["public"]["Enums"]["document_kind"]
          mime_type?: string | null
          notes?: string | null
          remind_days_before?: number
          size_bytes?: number | null
          storage_path: string
          tags?: string[]
          title: string
          transaction_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          entity_id?: string | null
          expires_on?: string | null
          household_id?: string
          id?: string
          issued_on?: string | null
          kind?: Database["public"]["Enums"]["document_kind"]
          mime_type?: string | null
          notes?: string | null
          remind_days_before?: number
          size_bytes?: number | null
          storage_path?: string
          tags?: string[]
          title?: string
          transaction_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_entity_id_household_id_fkey"
            columns: ["entity_id", "household_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "documents_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_transaction_id_household_id_fkey"
            columns: ["transaction_id", "household_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id", "household_id"]
          },
        ]
      }
      entities: {
        Row: {
          archived_at: string | null
          attributes: NonNullable<Json>
          created_at: string
          created_by: string | null
          household_id: string
          id: string
          kind: Database["public"]["Enums"]["entity_kind"]
          name: string
          photo_path: string | null
          subtitle: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          attributes?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          household_id: string
          id?: string
          kind: Database["public"]["Enums"]["entity_kind"]
          name: string
          photo_path?: string | null
          subtitle?: string | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          attributes?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          household_id?: string
          id?: string
          kind?: Database["public"]["Enums"]["entity_kind"]
          name?: string
          photo_path?: string | null
          subtitle?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "entities_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      goal_contributions: {
        Row: {
          amount: number
          contributed_on: string
          created_at: string
          goal_id: string
          household_id: string
          id: string
          transaction_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          contributed_on?: string
          created_at?: string
          goal_id: string
          household_id: string
          id?: string
          transaction_id?: string | null
        }
        Update: {
          amount?: number
          contributed_on?: string
          created_at?: string
          goal_id?: string
          household_id?: string
          id?: string
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "goal_contributions_goal_id_household_id_fkey"
            columns: ["goal_id", "household_id"]
            isOneToOne: false
            referencedRelation: "savings_goals"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "goal_contributions_goal_id_household_id_fkey"
            columns: ["goal_id", "household_id"]
            isOneToOne: false
            referencedRelation: "v_goal_progress"
            referencedColumns: ["goal_id", "household_id"]
          },
          {
            foreignKeyName: "goal_contributions_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goal_contributions_transaction_id_household_id_fkey"
            columns: ["transaction_id", "household_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id", "household_id"]
          },
        ]
      }
      habit_logs: {
        Row: {
          habit_id: string
          log_date: string
          times: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          habit_id: string
          log_date?: string
          times?: number
          user_id?: string
        }
        Update: {
          habit_id?: string
          log_date?: string
          times?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "habit_logs_habit_id_user_id_fkey"
            columns: ["habit_id", "user_id"]
            isOneToOne: false
            referencedRelation: "habits"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      habits: {
        Row: {
          archived_at: string | null
          created_at: string
          days_of_week: number[]
          icon: string | null
          id: string
          name: string
          reminder_times: string[]
          starts_on: string
          target_per_day: number
          tone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          days_of_week?: number[]
          icon?: string | null
          id?: string
          name: string
          reminder_times?: string[]
          starts_on?: string
          target_per_day?: number
          tone?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          days_of_week?: number[]
          icon?: string | null
          id?: string
          name?: string
          reminder_times?: string[]
          starts_on?: string
          target_per_day?: number
          tone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      health_events: {
        Row: {
          cost: number | null
          created_at: string
          created_by: string | null
          done_on: string
          entity_id: string
          household_id: string
          id: string
          kind: Database["public"]["Enums"]["health_event_kind"]
          name: string
          next_due_on: string | null
          notes: string | null
          provider: string | null
          reminder_id: string | null
          transaction_id: string | null
        }
        ComputedFields: never
        Insert: {
          cost?: number | null
          created_at?: string
          created_by?: string | null
          done_on?: string
          entity_id: string
          household_id: string
          id?: string
          kind: Database["public"]["Enums"]["health_event_kind"]
          name: string
          next_due_on?: string | null
          notes?: string | null
          provider?: string | null
          reminder_id?: string | null
          transaction_id?: string | null
        }
        Update: {
          cost?: number | null
          created_at?: string
          created_by?: string | null
          done_on?: string
          entity_id?: string
          household_id?: string
          id?: string
          kind?: Database["public"]["Enums"]["health_event_kind"]
          name?: string
          next_due_on?: string | null
          notes?: string | null
          provider?: string | null
          reminder_id?: string | null
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "health_events_entity_id_household_id_fkey"
            columns: ["entity_id", "household_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "health_events_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "health_events_reminder_id_household_id_fkey"
            columns: ["reminder_id", "household_id"]
            isOneToOne: false
            referencedRelation: "reminders"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "health_events_transaction_id_household_id_fkey"
            columns: ["transaction_id", "household_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id", "household_id"]
          },
        ]
      }
      household_invites: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          household_id: string
          id: string
          invited_by: string | null
          role: Database["public"]["Enums"]["member_role"]
          token: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at?: string
          household_id: string
          id?: string
          invited_by?: string | null
          role?: Database["public"]["Enums"]["member_role"]
          token?: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          household_id?: string
          id?: string
          invited_by?: string | null
          role?: Database["public"]["Enums"]["member_role"]
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_invites_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      household_members: {
        Row: {
          household_id: string
          joined_at: string
          role: Database["public"]["Enums"]["member_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          household_id: string
          joined_at?: string
          role?: Database["public"]["Enums"]["member_role"]
          user_id: string
        }
        Update: {
          household_id?: string
          joined_at?: string
          role?: Database["public"]["Enums"]["member_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_members_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      households: {
        Row: {
          created_at: string
          created_by: string | null
          currency: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      measurements: {
        Row: {
          created_at: string
          created_by: string | null
          entity_id: string
          household_id: string
          id: string
          measured_at: string
          metric: string
          notes: string | null
          unit: string | null
          value: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          entity_id: string
          household_id: string
          id?: string
          measured_at?: string
          metric: string
          notes?: string | null
          unit?: string | null
          value: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          entity_id?: string
          household_id?: string
          id?: string
          measured_at?: string
          metric?: string
          notes?: string | null
          unit?: string | null
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "measurements_entity_id_household_id_fkey"
            columns: ["entity_id", "household_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "measurements_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      medication_logs: {
        Row: {
          household_id: string
          id: string
          medication_id: string
          scheduled_for: string
          skipped: boolean
          taken_at: string | null
        }
        ComputedFields: never
        Insert: {
          household_id: string
          id?: string
          medication_id: string
          scheduled_for: string
          skipped?: boolean
          taken_at?: string | null
        }
        Update: {
          household_id?: string
          id?: string
          medication_id?: string
          scheduled_for?: string
          skipped?: boolean
          taken_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "medication_logs_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medication_logs_medication_id_household_id_fkey"
            columns: ["medication_id", "household_id"]
            isOneToOne: false
            referencedRelation: "medications"
            referencedColumns: ["id", "household_id"]
          },
        ]
      }
      medications: {
        Row: {
          created_at: string
          days_of_week: number[]
          dosage: string | null
          ends_on: string | null
          entity_id: string
          household_id: string
          id: string
          name: string
          notes: string | null
          starts_on: string
          times: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          days_of_week?: number[]
          dosage?: string | null
          ends_on?: string | null
          entity_id: string
          household_id: string
          id?: string
          name: string
          notes?: string | null
          starts_on?: string
          times?: string[]
          updated_at?: string
        }
        Update: {
          created_at?: string
          days_of_week?: number[]
          dosage?: string | null
          ends_on?: string | null
          entity_id?: string
          household_id?: string
          id?: string
          name?: string
          notes?: string | null
          starts_on?: string
          times?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "medications_entity_id_household_id_fkey"
            columns: ["entity_id", "household_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "medications_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      notes: {
        Row: {
          author_id: string
          body: string
          created_at: string
          entity_id: string | null
          household_id: string
          id: string
          pinned: boolean
          search: unknown
          tags: string[]
          title: string
          updated_at: string
          visibility: Database["public"]["Enums"]["note_visibility"]
        }
        ComputedFields: never
        Insert: {
          author_id?: string
          body?: string
          created_at?: string
          entity_id?: string | null
          household_id: string
          id?: string
          pinned?: boolean
          search?: never
          tags?: string[]
          title?: string
          updated_at?: string
          visibility?: Database["public"]["Enums"]["note_visibility"]
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          entity_id?: string | null
          household_id?: string
          id?: string
          pinned?: boolean
          search?: never
          tags?: string[]
          title?: string
          updated_at?: string
          visibility?: Database["public"]["Enums"]["note_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "notes_entity_id_household_id_fkey"
            columns: ["entity_id", "household_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "notes_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_log: {
        Row: {
          id: number
          kind: string
          ref_id: string | null
          ref_table: string
          sent_at: string
          sent_for: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: never
          kind: string
          ref_id?: string | null
          ref_table?: string
          sent_at?: string
          sent_for?: string
          user_id: string
        }
        Update: {
          id?: never
          kind?: string
          ref_id?: string | null
          ref_table?: string
          sent_at?: string
          sent_for?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_settings: {
        Row: {
          categories: NonNullable<Json>
          daily_digest_time: string
          push_enabled: boolean
          quiet_end: string | null
          quiet_start: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          categories?: NonNullable<Json>
          daily_digest_time?: string
          push_enabled?: boolean
          quiet_end?: string | null
          quiet_start?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          categories?: NonNullable<Json>
          daily_digest_time?: string
          push_enabled?: boolean
          quiet_end?: string | null
          quiet_start?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      personal_goal_logs: {
        Row: {
          amount: number
          created_at: string
          goal_id: string
          id: string
          logged_on: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          goal_id: string
          id?: string
          logged_on?: string
          user_id?: string
        }
        Update: {
          amount?: number
          created_at?: string
          goal_id?: string
          id?: string
          logged_on?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "personal_goal_logs_goal_id_user_id_fkey"
            columns: ["goal_id", "user_id"]
            isOneToOne: false
            referencedRelation: "personal_goals"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      personal_goals: {
        Row: {
          archived_at: string | null
          created_at: string
          id: string
          target_date: string | null
          target_value: number
          title: string
          unit: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          id?: string
          target_date?: string | null
          target_value: number
          title: string
          unit: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          id?: string
          target_date?: string | null
          target_value?: number
          title?: string
          unit?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          default_household_id: string | null
          display_name: string
          id: string
          locale: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          default_household_id?: string | null
          display_name?: string
          id: string
          locale?: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          default_household_id?: string | null
          display_name?: string
          id?: string
          locale?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_default_household_fk"
            columns: ["default_household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth_key: string
          created_at: string
          endpoint: string
          id: string
          last_used_at: string | null
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth_key: string
          created_at?: string
          endpoint: string
          id?: string
          last_used_at?: string | null
          p256dh: string
          user_agent?: string | null
          user_id?: string
        }
        Update: {
          auth_key?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_used_at?: string | null
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      recurring_items: {
        Row: {
          account_id: string | null
          amount: number
          auto_post: boolean
          category_id: string | null
          created_at: string
          created_by: string | null
          ends_on: string | null
          entity_id: string | null
          frequency: Database["public"]["Enums"]["frequency"]
          household_id: string
          id: string
          interval_count: number
          kind: Database["public"]["Enums"]["recurring_kind"]
          name: string
          next_due_on: string
          notes: string | null
          paused_at: string | null
          remind_days_before: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          amount: number
          auto_post?: boolean
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          ends_on?: string | null
          entity_id?: string | null
          frequency?: Database["public"]["Enums"]["frequency"]
          household_id: string
          id?: string
          interval_count?: number
          kind: Database["public"]["Enums"]["recurring_kind"]
          name: string
          next_due_on: string
          notes?: string | null
          paused_at?: string | null
          remind_days_before?: number
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          auto_post?: boolean
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          ends_on?: string | null
          entity_id?: string | null
          frequency?: Database["public"]["Enums"]["frequency"]
          household_id?: string
          id?: string
          interval_count?: number
          kind?: Database["public"]["Enums"]["recurring_kind"]
          name?: string
          next_due_on?: string
          notes?: string | null
          paused_at?: string | null
          remind_days_before?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_items_account_id_household_id_fkey"
            columns: ["account_id", "household_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "recurring_items_account_id_household_id_fkey"
            columns: ["account_id", "household_id"]
            isOneToOne: false
            referencedRelation: "v_account_balances"
            referencedColumns: ["account_id", "household_id"]
          },
          {
            foreignKeyName: "recurring_items_category_id_household_id_fkey"
            columns: ["category_id", "household_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "recurring_items_entity_id_household_id_fkey"
            columns: ["entity_id", "household_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "recurring_items_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      reminders: {
        Row: {
          category: Database["public"]["Enums"]["reminder_category"]
          completed_at: string | null
          created_at: string
          created_by: string | null
          due_on: string
          due_time: string | null
          entity_id: string | null
          household_id: string
          id: string
          notes: string | null
          remind_days_before: number
          repeat_frequency: Database["public"]["Enums"]["frequency"] | null
          repeat_interval: number
          snoozed_until: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: Database["public"]["Enums"]["reminder_category"]
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          due_on: string
          due_time?: string | null
          entity_id?: string | null
          household_id: string
          id?: string
          notes?: string | null
          remind_days_before?: number
          repeat_frequency?: Database["public"]["Enums"]["frequency"] | null
          repeat_interval?: number
          snoozed_until?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: Database["public"]["Enums"]["reminder_category"]
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          due_on?: string
          due_time?: string | null
          entity_id?: string | null
          household_id?: string
          id?: string
          notes?: string | null
          remind_days_before?: number
          repeat_frequency?: Database["public"]["Enums"]["frequency"] | null
          repeat_interval?: number
          snoozed_until?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminders_entity_id_household_id_fkey"
            columns: ["entity_id", "household_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "reminders_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      savings_goals: {
        Row: {
          account_id: string | null
          archived_at: string | null
          completed_at: string | null
          created_at: string
          household_id: string
          id: string
          monthly_contribution: number | null
          name: string
          target_amount: number
          target_date: string | null
          tone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          archived_at?: string | null
          completed_at?: string | null
          created_at?: string
          household_id: string
          id?: string
          monthly_contribution?: number | null
          name: string
          target_amount: number
          target_date?: string | null
          tone?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          archived_at?: string | null
          completed_at?: string | null
          created_at?: string
          household_id?: string
          id?: string
          monthly_contribution?: number | null
          name?: string
          target_amount?: number
          target_date?: string | null
          tone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "savings_goals_account_id_household_id_fkey"
            columns: ["account_id", "household_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "savings_goals_account_id_household_id_fkey"
            columns: ["account_id", "household_id"]
            isOneToOne: false
            referencedRelation: "v_account_balances"
            referencedColumns: ["account_id", "household_id"]
          },
          {
            foreignKeyName: "savings_goals_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      task_lists: {
        Row: {
          archived_at: string | null
          created_at: string
          entity_id: string | null
          household_id: string
          id: string
          kind: Database["public"]["Enums"]["task_list_kind"]
          name: string
          sort_order: number
          tone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          entity_id?: string | null
          household_id: string
          id?: string
          kind?: Database["public"]["Enums"]["task_list_kind"]
          name: string
          sort_order?: number
          tone?: string | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          entity_id?: string | null
          household_id?: string
          id?: string
          kind?: Database["public"]["Enums"]["task_list_kind"]
          name?: string
          sort_order?: number
          tone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_lists_entity_id_household_id_fkey"
            columns: ["entity_id", "household_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "task_lists_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assignee_id: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string | null
          due_on: string | null
          due_time: string | null
          entity_id: string | null
          household_id: string
          id: string
          list_id: string | null
          notes: string | null
          parent_id: string | null
          priority: Database["public"]["Enums"]["priority"]
          quantity: string | null
          remind_minutes_before: number | null
          repeat_frequency: Database["public"]["Enums"]["frequency"] | null
          repeat_interval: number
          section: string | null
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignee_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string | null
          due_on?: string | null
          due_time?: string | null
          entity_id?: string | null
          household_id: string
          id?: string
          list_id?: string | null
          notes?: string | null
          parent_id?: string | null
          priority?: Database["public"]["Enums"]["priority"]
          quantity?: string | null
          remind_minutes_before?: number | null
          repeat_frequency?: Database["public"]["Enums"]["frequency"] | null
          repeat_interval?: number
          section?: string | null
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          assignee_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string | null
          due_on?: string | null
          due_time?: string | null
          entity_id?: string | null
          household_id?: string
          id?: string
          list_id?: string | null
          notes?: string | null
          parent_id?: string | null
          priority?: Database["public"]["Enums"]["priority"]
          quantity?: string | null
          remind_minutes_before?: number | null
          repeat_frequency?: Database["public"]["Enums"]["frequency"] | null
          repeat_interval?: number
          section?: string | null
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_entity_id_household_id_fkey"
            columns: ["entity_id", "household_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "tasks_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_list_id_household_id_fkey"
            columns: ["list_id", "household_id"]
            isOneToOne: false
            referencedRelation: "task_lists"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "tasks_parent_id_household_id_fkey"
            columns: ["parent_id", "household_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id", "household_id"]
          },
        ]
      }
      transactions: {
        Row: {
          account_id: string
          amount: number
          category_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          entity_id: string | null
          household_id: string
          id: string
          kind: Database["public"]["Enums"]["txn_kind"]
          merchant: string | null
          notes: string | null
          occurred_on: string
          recurring_id: string | null
          transfer_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          amount: number
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          entity_id?: string | null
          household_id: string
          id?: string
          kind: Database["public"]["Enums"]["txn_kind"]
          merchant?: string | null
          notes?: string | null
          occurred_on?: string
          recurring_id?: string | null
          transfer_id?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          amount?: number
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          entity_id?: string | null
          household_id?: string
          id?: string
          kind?: Database["public"]["Enums"]["txn_kind"]
          merchant?: string | null
          notes?: string | null
          occurred_on?: string
          recurring_id?: string | null
          transfer_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_household_id_fkey"
            columns: ["account_id", "household_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "transactions_account_id_household_id_fkey"
            columns: ["account_id", "household_id"]
            isOneToOne: false
            referencedRelation: "v_account_balances"
            referencedColumns: ["account_id", "household_id"]
          },
          {
            foreignKeyName: "transactions_category_id_household_id_fkey"
            columns: ["category_id", "household_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "transactions_entity_id_household_id_fkey"
            columns: ["entity_id", "household_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "transactions_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_recurring_id_household_id_fkey"
            columns: ["recurring_id", "household_id"]
            isOneToOne: false
            referencedRelation: "recurring_items"
            referencedColumns: ["id", "household_id"]
          },
        ]
      }
      vault_items: {
        Row: {
          ciphertext: string
          created_at: string
          id: string
          iv: string
          updated_at: string
          user_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          ciphertext: string
          created_at?: string
          id?: string
          iv: string
          updated_at?: string
          user_id?: string
          version?: number
        }
        Update: {
          ciphertext?: string
          created_at?: string
          id?: string
          iv?: string
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: []
      }
      vault_settings: {
        Row: {
          created_at: string
          kdf_params: NonNullable<Json>
          kdf_salt: string
          key_check: string
          updated_at: string
          user_id: string
          version: number
          wrapped_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          kdf_params?: NonNullable<Json>
          kdf_salt: string
          key_check: string
          updated_at?: string
          user_id?: string
          version?: number
          wrapped_key: string
        }
        Update: {
          created_at?: string
          kdf_params?: NonNullable<Json>
          kdf_salt?: string
          key_check?: string
          updated_at?: string
          user_id?: string
          version?: number
          wrapped_key?: string
        }
        Relationships: []
      }
      vehicle_fuel_logs: {
        Row: {
          created_at: string
          created_by: string | null
          entity_id: string
          filled_on: string
          full_tank: boolean
          household_id: string
          id: string
          liters: number
          notes: string | null
          odometer_km: number
          price_per_liter: number | null
          station: string | null
          total_cost: number
          transaction_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          entity_id: string
          filled_on?: string
          full_tank?: boolean
          household_id: string
          id?: string
          liters: number
          notes?: string | null
          odometer_km: number
          price_per_liter?: never
          station?: string | null
          total_cost: number
          transaction_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          entity_id?: string
          filled_on?: string
          full_tank?: boolean
          household_id?: string
          id?: string
          liters?: number
          notes?: string | null
          odometer_km?: number
          price_per_liter?: never
          station?: string | null
          total_cost?: number
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_fuel_logs_entity_id_household_id_fkey"
            columns: ["entity_id", "household_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "vehicle_fuel_logs_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_fuel_logs_transaction_id_household_id_fkey"
            columns: ["transaction_id", "household_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id", "household_id"]
          },
        ]
      }
    }
    Views: {
      v_account_balances: {
        Row: {
          account_id: string | null
          balance: number | null
          household_id: string | null
          name: string | null
          type: Database["public"]["Enums"]["account_type"] | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "accounts_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      v_budget_progress: {
        Row: {
          budget: number | null
          budget_id: string | null
          category_id: string | null
          category_name: string | null
          household_id: string | null
          pct: number | null
          remaining: number | null
          spent: number | null
          warn_at_pct: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "budgets_category_id_household_id_fkey"
            columns: ["category_id", "household_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "budgets_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      v_debt_balance: {
        Row: {
          counterparty: string | null
          debt_id: string | null
          direction: Database["public"]["Enums"]["debt_direction"] | null
          household_id: string | null
          paid: number | null
          principal: number | null
          remaining: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "debts_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      v_goal_progress: {
        Row: {
          goal_id: string | null
          household_id: string | null
          name: string | null
          pct: number | null
          saved: number | null
          target_amount: number | null
          target_date: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "savings_goals_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      v_personal_goal_progress: {
        Row: {
          done: number | null
          goal_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_today_alerts: {
        Row: {
          days_left: number | null
          due_on: string | null
          entity_id: string | null
          household_id: string | null
          source: string | null
          source_id: string | null
          title: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_vehicle_fuel_stats: {
        Row: {
          cost_per_km: number | null
          entity_id: string | null
          filled_on: string | null
          fuel_log_id: string | null
          household_id: string | null
          km_since_prev: number | null
          l_per_100km: number | null
          liters: number | null
          odometer_km: number | null
          price_per_liter: number | null
          total_cost: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "vehicle_fuel_logs_entity_id_household_id_fkey"
            columns: ["entity_id", "household_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "vehicle_fuel_logs_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      accept_invite: { Args: { p_token: string }; Returns: string }
      add_period: {
        Args: {
          d: string
          f: Database["public"]["Enums"]["frequency"]
          n?: number
        }
        Returns: string
      }
      current_context: {
        Args: never
        Returns: {
          display_name: string | null
          household_id: string | null
          timezone: string | null
          user_id: string | null
        }[]
      }
      create_transfer: {
        Args: {
          p_amount: number
          p_from: string
          p_household: string
          p_note?: string
          p_on?: string
          p_to: string
        }
        Returns: string
      }
      habit_streak: {
        Args: { p_as_of?: string; p_habit: string }
        Returns: number
      }
      is_member: {
        Args: {
          hid: string
          min_role?: Database["public"]["Enums"]["member_role"]
        }
        Returns: boolean
      }
      mark_recurring_paid: {
        Args: { p_account: string; p_amount: number; p_due: string; p_id: string; p_on: string }
        Returns: string
      }
      normalize_locale: { Args: { tag: string }; Returns: string }
      search_all: {
        Args: { per_kind?: number; q: string }
        Returns: {
          amount: number | null
          extra: string | null
          id: string
          kind: string
          on_date: string | null
          snippet: string | null
          title: string | null
        }[]
      }
      seed_default_categories: {
        Args: { hid: string; p_locale?: string }
        Returns: undefined
      }
      shares_household_with: { Args: { other: string }; Returns: boolean }
      spending_by_category: {
        Args: { p_from: string; p_household: string; p_to: string }
        Returns: {
          category_id: string | null
          name: string | null
          total: number
        }[]
      }
      storage_household: { Args: { object_name: string }; Returns: string }
    }
    Enums: {
      account_type:
        | "checking"
        | "savings"
        | "credit_card"
        | "cash"
        | "investment"
      category_kind: "expense" | "income"
      debt_direction: "i_owe" | "owed_to_me"
      document_kind:
        | "invoice"
        | "contract"
        | "policy"
        | "id_document"
        | "warranty"
        | "manual"
        | "medical"
        | "other"
      entity_kind:
        | "property"
        | "vehicle"
        | "pet"
        | "person"
        | "appliance"
        | "trip"
      frequency: "daily" | "weekly" | "monthly" | "quarterly" | "yearly"
      health_event_kind:
        | "vaccine"
        | "dewormer"
        | "checkup"
        | "exam"
        | "procedure"
        | "other"
      member_role: "owner" | "admin" | "member" | "viewer"
      note_visibility: "private" | "household"
      priority: "low" | "medium" | "high"
      recurring_kind: "subscription" | "bill" | "installment" | "income"
      reminder_category:
        | "inspection"
        | "insurance"
        | "tax"
        | "maintenance"
        | "warranty"
        | "vaccine"
        | "appointment"
        | "document"
        | "birthday"
        | "other"
      task_list_kind: "tasks" | "shopping" | "packing"
      txn_kind: "expense" | "income" | "transfer"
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
      account_type: [
        "checking",
        "savings",
        "credit_card",
        "cash",
        "investment",
      ],
      category_kind: ["expense", "income"],
      debt_direction: ["i_owe", "owed_to_me"],
      document_kind: [
        "invoice",
        "contract",
        "policy",
        "id_document",
        "warranty",
        "manual",
        "medical",
        "other",
      ],
      entity_kind: [
        "property",
        "vehicle",
        "pet",
        "person",
        "appliance",
        "trip",
      ],
      frequency: ["daily", "weekly", "monthly", "quarterly", "yearly"],
      health_event_kind: [
        "vaccine",
        "dewormer",
        "checkup",
        "exam",
        "procedure",
        "other",
      ],
      member_role: ["owner", "admin", "member", "viewer"],
      note_visibility: ["private", "household"],
      priority: ["low", "medium", "high"],
      recurring_kind: ["subscription", "bill", "installment", "income"],
      reminder_category: [
        "inspection",
        "insurance",
        "tax",
        "maintenance",
        "warranty",
        "vaccine",
        "appointment",
        "document",
        "birthday",
        "other",
      ],
      task_list_kind: ["tasks", "shopping", "packing"],
      txn_kind: ["expense", "income", "transfer"],
    },
  },
} as const
