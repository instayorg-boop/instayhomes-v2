export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      admin_deletion_challenges: {
        Row: {
          admin_user_id: string;
          attempts: number;
          code_hash: string;
          consumed_at: string | null;
          created_at: string;
          expires_at: string;
          id: string;
          target_id: string;
          target_type: string;
        };
        Insert: {
          admin_user_id: string;
          attempts?: number;
          code_hash: string;
          consumed_at?: string | null;
          created_at?: string;
          expires_at: string;
          id?: string;
          target_id: string;
          target_type: string;
        };
        Update: {
          admin_user_id?: string;
          attempts?: number;
          code_hash?: string;
          consumed_at?: string | null;
          created_at?: string;
          expires_at?: string;
          id?: string;
          target_id?: string;
          target_type?: string;
        };
        Relationships: [];
      };
      audit_log: {
        Row: {
          action: string;
          actor: string | null;
          area: string;
          by_id: string | null;
          by_name: string;
          created_at: string;
          entity_id: string;
          entity_label: string;
          id: number;
          reason: string | null;
          summary: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor?: string | null;
          area: string;
          by_id?: string | null;
          by_name?: string;
          created_at?: string;
          entity_id: string;
          entity_label?: string;
          id?: never;
          reason?: string | null;
          summary?: string;
        };
        Update: {
          action?: string;
          actor?: string | null;
          area?: string;
          by_id?: string | null;
          by_name?: string;
          created_at?: string;
          entity_id?: string;
          entity_label?: string;
          id?: never;
          reason?: string | null;
          summary?: string;
        };
        Relationships: [];
      };
      blog_posts: {
        Row: {
          body: string;
          category: string;
          created_at: string;
          dek: string;
          image: string | null;
          image_alt: string;
          published_on: string | null;
          slug: string;
          status: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string;
          category: string;
          created_at?: string;
          dek?: string;
          image?: string | null;
          image_alt?: string;
          published_on?: string | null;
          slug: string;
          status?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          body?: string;
          category?: string;
          created_at?: string;
          dek?: string;
          image?: string | null;
          image_alt?: string;
          published_on?: string | null;
          slug?: string;
          status?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      campaigns: {
        Row: {
          created_at: string;
          created_by: string;
          id: string;
          name: string;
          slug: string;
          source: string;
          visits: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string;
          id?: string;
          name: string;
          slug: string;
          source: string;
          visits?: number;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          id?: string;
          name?: string;
          slug?: string;
          source?: string;
          visits?: number;
        };
        Relationships: [];
      };
      campuses: {
        Row: {
          active: boolean;
          city: string;
          created_at: string;
          id: string;
          lat: number;
          lng: number;
          name: string;
          university_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          city: string;
          created_at?: string;
          id?: string;
          lat: number;
          lng: number;
          name: string;
          university_id: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          city?: string;
          created_at?: string;
          id?: string;
          lat?: number;
          lng?: number;
          name?: string;
          university_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "campuses_university_id_fkey";
            columns: ["university_id"];
            isOneToOne: false;
            referencedRelation: "universities";
            referencedColumns: ["id"];
          },
        ];
      };
      claims: {
        Row: {
          assigned_to: string | null;
          closed_at: string | null;
          closed_by: string | null;
          closing_note: string | null;
          created_at: string;
          details: string;
          home_name: string;
          listing_id: string | null;
          outcome: string;
          phone: string;
          problem: string;
          reference: string;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          assigned_to?: string | null;
          closed_at?: string | null;
          closed_by?: string | null;
          closing_note?: string | null;
          created_at?: string;
          details?: string;
          home_name?: string;
          listing_id?: string | null;
          outcome: string;
          phone?: string;
          problem: string;
          reference: string;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          assigned_to?: string | null;
          closed_at?: string | null;
          closed_by?: string | null;
          closing_note?: string | null;
          created_at?: string;
          details?: string;
          home_name?: string;
          listing_id?: string | null;
          outcome?: string;
          phone?: string;
          problem?: string;
          reference?: string;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "claims_assigned_to_fkey";
            columns: ["assigned_to"];
            isOneToOne: false;
            referencedRelation: "team_members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "claims_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      contact_events: {
        Row: {
          created_at: string;
          listing_id: string;
          room_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          listing_id: string;
          room_id?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          listing_id?: string;
          room_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "contact_events_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      home_reports: {
        Row: {
          assigned_to: string | null;
          closed_at: string | null;
          closed_by: string | null;
          closing_note: string | null;
          created_at: string;
          details: string;
          id: string;
          listing_id: string;
          outcome: string | null;
          reason: string;
          status: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          assigned_to?: string | null;
          closed_at?: string | null;
          closed_by?: string | null;
          closing_note?: string | null;
          created_at?: string;
          details?: string;
          id?: string;
          listing_id: string;
          outcome?: string | null;
          reason: string;
          status?: string;
          user_id?: string | null;
        };
        Update: {
          assigned_to?: string | null;
          closed_at?: string | null;
          closed_by?: string | null;
          closing_note?: string | null;
          created_at?: string;
          details?: string;
          id?: string;
          listing_id?: string;
          outcome?: string | null;
          reason?: string;
          status?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "home_reports_assigned_to_fkey";
            columns: ["assigned_to"];
            isOneToOne: false;
            referencedRelation: "team_members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "home_reports_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      landlord_notes: {
        Row: {
          body: string;
          by_id: string | null;
          by_name: string;
          created_at: string;
          id: string;
          landlord_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          by_id?: string | null;
          by_name?: string;
          created_at?: string;
          id?: string;
          landlord_id: string;
        };
        Update: {
          body?: string;
          by_id?: string | null;
          by_name?: string;
          created_at?: string;
          id?: string;
          landlord_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "landlord_notes_landlord_id_fkey";
            columns: ["landlord_id"];
            isOneToOne: false;
            referencedRelation: "landlords";
            referencedColumns: ["id"];
          },
        ];
      };
      landlords: {
        Row: {
          active: boolean;
          check_id: boolean;
          check_ownership: boolean;
          check_visited: boolean;
          created_at: string;
          deactivated_at: string | null;
          deactivated_reason: string | null;
          email: string;
          first_name: string;
          id: string;
          phone: string;
          photo: string;
          updated_at: string;
          verification: string;
          verified_at: string | null;
          verified_by: string | null;
          whatsapp: string;
          years: number;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          check_id?: boolean;
          check_ownership?: boolean;
          check_visited?: boolean;
          created_at?: string;
          deactivated_at?: string | null;
          deactivated_reason?: string | null;
          email?: string;
          first_name: string;
          id?: string;
          phone?: string;
          photo?: string;
          updated_at?: string;
          verification?: string;
          verified_at?: string | null;
          verified_by?: string | null;
          whatsapp?: string;
          years?: number;
        };
        Update: {
          active?: boolean;
          check_id?: boolean;
          check_ownership?: boolean;
          check_visited?: boolean;
          created_at?: string;
          deactivated_at?: string | null;
          deactivated_reason?: string | null;
          email?: string;
          first_name?: string;
          id?: string;
          phone?: string;
          photo?: string;
          updated_at?: string;
          verification?: string;
          verified_at?: string | null;
          verified_by?: string | null;
          whatsapp?: string;
          years?: number;
        };
        Relationships: [];
      };
      listing_campuses: {
        Row: {
          campus_id: string;
          distance_km: number;
          listing_id: string;
          manual: boolean;
        };
        ComputedFields: never;
        Insert: {
          campus_id: string;
          distance_km: number;
          listing_id: string;
          manual?: boolean;
        };
        Update: {
          campus_id?: string;
          distance_km?: number;
          listing_id?: string;
          manual?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "listing_campuses_campus_id_fkey";
            columns: ["campus_id"];
            isOneToOne: false;
            referencedRelation: "campuses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "listing_campuses_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      listing_photos: {
        Row: {
          alt: string;
          id: string;
          listing_id: string;
          position: number;
          src: string;
        };
        ComputedFields: never;
        Insert: {
          alt?: string;
          id?: string;
          listing_id: string;
          position?: number;
          src: string;
        };
        Update: {
          alt?: string;
          id?: string;
          listing_id?: string;
          position?: number;
          src?: string;
        };
        Relationships: [
          {
            foreignKeyName: "listing_photos_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      listing_rooms: {
        Row: {
          available_from: string | null;
          available_rooms: number;
          bed: string;
          deposit_amount: number | null;
          deposit_months: boolean;
          description: string;
          features: string[];
          floor: string;
          id: string;
          listing_id: string;
          name: string;
          position: number;
          price: number;
          sharing: number;
          short_name: string;
          size: string;
        };
        ComputedFields: never;
        Insert: {
          available_from?: string | null;
          available_rooms?: number;
          bed?: string;
          deposit_amount?: number | null;
          deposit_months?: boolean;
          description?: string;
          features?: string[];
          floor?: string;
          id?: string;
          listing_id: string;
          name: string;
          position?: number;
          price: number;
          sharing?: number;
          short_name?: string;
          size?: string;
        };
        Update: {
          available_from?: string | null;
          available_rooms?: number;
          bed?: string;
          deposit_amount?: number | null;
          deposit_months?: boolean;
          description?: string;
          features?: string[];
          floor?: string;
          id?: string;
          listing_id?: string;
          name?: string;
          position?: number;
          price?: number;
          sharing?: number;
          short_name?: string;
          size?: string;
        };
        Relationships: [
          {
            foreignKeyName: "listing_rooms_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      listings: {
        Row: {
          amenities: string[];
          area: string;
          bills: string;
          city: string;
          cover_photo_id: string | null;
          created_at: string;
          deposit: string;
          description: string;
          gender: string;
          home_type: string;
          id: string;
          landlord_id: string | null;
          landlord_verified: boolean;
          featured: boolean;
          featured_at: string | null;
          lat: number | null;
          lng: number | null;
          min_stay: string;
          published_at: string | null;
          rules: string[];
          short_title: string;
          status: string;
          title: string;
          updated_at: string;
          video_url: string | null;
        };
        ComputedFields: never;
        Insert: {
          amenities?: string[];
          area?: string;
          bills?: string;
          city?: string;
          cover_photo_id?: string | null;
          created_at?: string;
          deposit?: string;
          description?: string;
          gender?: string;
          home_type?: string;
          id?: string;
          landlord_id?: string | null;
          landlord_verified?: boolean;
          featured?: boolean;
          featured_at?: string | null;
          lat?: number | null;
          lng?: number | null;
          min_stay?: string;
          published_at?: string | null;
          rules?: string[];
          short_title?: string;
          status?: string;
          title: string;
          updated_at?: string;
          video_url?: string | null;
        };
        Update: {
          amenities?: string[];
          area?: string;
          bills?: string;
          city?: string;
          cover_photo_id?: string | null;
          created_at?: string;
          deposit?: string;
          description?: string;
          gender?: string;
          home_type?: string;
          id?: string;
          landlord_id?: string | null;
          landlord_verified?: boolean;
          featured?: boolean;
          featured_at?: string | null;
          lat?: number | null;
          lng?: number | null;
          min_stay?: string;
          published_at?: string | null;
          rules?: string[];
          short_title?: string;
          status?: string;
          title?: string;
          updated_at?: string;
          video_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "listings_landlord_id_fkey";
            columns: ["landlord_id"];
            isOneToOne: false;
            referencedRelation: "landlords";
            referencedColumns: ["id"];
          },
        ];
      };
      launch_signups: {
        Row: {
          created_at: string;
          id: string;
          phone: string;
          user_id: string | null;
        };
        Insert: {
          created_at?: string;
          id?: string;
          phone: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          phone?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      notify_requests: {
        Row: {
          contact: string;
          created_at: string;
          id: string;
          university_id: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          contact: string;
          created_at?: string;
          id?: string;
          university_id: string;
          user_id?: string | null;
        };
        Update: {
          contact?: string;
          created_at?: string;
          id?: string;
          university_id?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "notify_requests_university_id_fkey";
            columns: ["university_id"];
            isOneToOne: false;
            referencedRelation: "universities";
            referencedColumns: ["id"];
          },
        ];
      };
      partners: {
        Row: {
          contact_name: string;
          created_at: string;
          email: string;
          id: string;
          name: string;
          notes: string;
          phone: string;
          rule: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          contact_name?: string;
          created_at?: string;
          email?: string;
          id?: string;
          name: string;
          notes?: string;
          phone?: string;
          rule?: NonNullable<Json>;
        };
        Update: {
          contact_name?: string;
          created_at?: string;
          email?: string;
          id?: string;
          name?: string;
          notes?: string;
          phone?: string;
          rule?: NonNullable<Json>;
        };
        Relationships: [];
      };
      plan_prices: {
        Row: {
          amount: number;
          early_ends_at: string | null;
          plan: string;
          regular_amount: number | null;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          amount: number;
          early_ends_at?: string | null;
          plan: string;
          regular_amount?: number | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          amount?: number;
          early_ends_at?: string | null;
          plan?: string;
          regular_amount?: number | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      payment_failures: {
        Row: {
          amount: number | null;
          claimed_user_id: string | null;
          created_at: string;
          email: string | null;
          http_status: number | null;
          id: string;
          method: string | null;
          phone_entered: string | null;
          plan: string | null;
          promo_code: string | null;
          reason: string;
          reference: string | null;
          stage: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          amount?: number | null;
          claimed_user_id?: string | null;
          created_at?: string;
          email?: string | null;
          http_status?: number | null;
          id?: string;
          method?: string | null;
          phone_entered?: string | null;
          plan?: string | null;
          promo_code?: string | null;
          reason: string;
          reference?: string | null;
          stage: string;
          user_id?: string | null;
        };
        Update: {
          amount?: number | null;
          claimed_user_id?: string | null;
          created_at?: string;
          email?: string | null;
          http_status?: number | null;
          id?: string;
          method?: string | null;
          phone_entered?: string | null;
          plan?: string | null;
          promo_code?: string | null;
          reason?: string;
          reference?: string | null;
          stage?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          amount: number;
          completed_at: string | null;
          created_at: string;
          currency: string;
          email: string;
          failure_reason: string | null;
          id: string;
          method: string;
          operator: string | null;
          phone: string | null;
          plan: string;
          promo_code: string | null;
          provider_reference: string | null;
          receipt_sent_at: string | null;
          reference: string;
          status: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          completed_at?: string | null;
          created_at?: string;
          currency?: string;
          email: string;
          failure_reason?: string | null;
          id?: string;
          method?: string;
          operator?: string | null;
          phone?: string | null;
          plan: string;
          promo_code?: string | null;
          provider_reference?: string | null;
          receipt_sent_at?: string | null;
          reference: string;
          status?: string;
          user_id: string;
        };
        Update: {
          amount?: number;
          completed_at?: string | null;
          created_at?: string;
          currency?: string;
          email?: string;
          failure_reason?: string | null;
          id?: string;
          method?: string;
          operator?: string | null;
          phone?: string | null;
          plan?: string;
          promo_code?: string | null;
          provider_reference?: string | null;
          receipt_sent_at?: string | null;
          reference?: string;
          status?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          campaign_slug: string | null;
          created_at: string;
          id: string;
          name: string;
          phone: string;
          source: string | null;
          source_detail: string | null;
          university_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          campaign_slug?: string | null;
          created_at?: string;
          id: string;
          name?: string;
          phone?: string;
          source?: string | null;
          source_detail?: string | null;
          university_id?: string | null;
          updated_at?: string;
        };
        Update: {
          campaign_slug?: string | null;
          created_at?: string;
          id?: string;
          name?: string;
          phone?: string;
          source?: string | null;
          source_detail?: string | null;
          university_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_university_id_fkey";
            columns: ["university_id"];
            isOneToOne: false;
            referencedRelation: "universities";
            referencedColumns: ["id"];
          },
        ];
      };
      promo_codes: {
        Row: {
          active: boolean;
          code: string;
          created_at: string;
          ends: string;
          partner_id: string | null;
          plans: string[];
          starts: string;
          type: string;
          usage_limit: number | null;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          code: string;
          created_at?: string;
          ends: string;
          partner_id?: string | null;
          plans?: string[];
          starts: string;
          type: string;
          usage_limit?: number | null;
          value: number;
        };
        Update: {
          active?: boolean;
          code?: string;
          created_at?: string;
          ends?: string;
          partner_id?: string | null;
          plans?: string[];
          starts?: string;
          type?: string;
          usage_limit?: number | null;
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: "promo_codes_partner_id_fkey";
            columns: ["partner_id"];
            isOneToOne: false;
            referencedRelation: "partners";
            referencedColumns: ["id"];
          },
        ];
      };
      report_notes: {
        Row: {
          body: string;
          by_id: string | null;
          by_name: string;
          claim_reference: string | null;
          created_at: string;
          home_report_id: string | null;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          by_id?: string | null;
          by_name?: string;
          claim_reference?: string | null;
          created_at?: string;
          home_report_id?: string | null;
          id?: string;
        };
        Update: {
          body?: string;
          by_id?: string | null;
          by_name?: string;
          claim_reference?: string | null;
          created_at?: string;
          home_report_id?: string | null;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "report_notes_claim_reference_fkey";
            columns: ["claim_reference"];
            isOneToOne: false;
            referencedRelation: "claims";
            referencedColumns: ["reference"];
          },
          {
            foreignKeyName: "report_notes_home_report_id_fkey";
            columns: ["home_report_id"];
            isOneToOne: false;
            referencedRelation: "home_reports";
            referencedColumns: ["id"];
          },
        ];
      };
      room_photos: {
        Row: {
          alt: string;
          id: string;
          position: number;
          room_id: string;
          src: string;
        };
        ComputedFields: never;
        Insert: {
          alt?: string;
          id?: string;
          position?: number;
          room_id: string;
          src: string;
        };
        Update: {
          alt?: string;
          id?: string;
          position?: number;
          room_id?: string;
          src?: string;
        };
        Relationships: [
          {
            foreignKeyName: "room_photos_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "listing_rooms";
            referencedColumns: ["id"];
          },
        ];
      };
      saved_homes: {
        Row: {
          created_at: string;
          listing_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          listing_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          listing_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "saved_homes_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      subscriptions: {
        Row: {
          ended_at: string | null;
          ends_at: string;
          id: string;
          payment_id: string;
          plan: string;
          starts_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          ended_at?: string | null;
          ends_at: string;
          id?: string;
          payment_id: string;
          plan: string;
          starts_at: string;
          user_id: string;
        };
        Update: {
          ended_at?: string | null;
          ends_at?: string;
          id?: string;
          payment_id?: string;
          plan?: string;
          starts_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      team_members: {
        Row: {
          email: string;
          id: string;
          invited_at: string;
          invited_by: string | null;
          last_active_at: string | null;
          name: string;
          role: string;
          status: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          email: string;
          id?: string;
          invited_at?: string;
          invited_by?: string | null;
          last_active_at?: string | null;
          name: string;
          role: string;
          status?: string;
          user_id?: string | null;
        };
        Update: {
          email?: string;
          id?: string;
          invited_at?: string;
          invited_by?: string | null;
          last_active_at?: string | null;
          name?: string;
          role?: string;
          status?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "team_members_invited_by_fkey";
            columns: ["invited_by"];
            isOneToOne: false;
            referencedRelation: "team_members";
            referencedColumns: ["id"];
          },
        ];
      };
      universities: {
        Row: {
          city: string;
          created_at: string;
          id: string;
          logo: string;
          name: string;
          short: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          city?: string;
          created_at?: string;
          id?: string;
          logo?: string;
          name: string;
          short: string;
          updated_at?: string;
        };
        Update: {
          city?: string;
          created_at?: string;
          id?: string;
          logo?: string;
          name?: string;
          short?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      consume_admin_deletion_code: {
        Args: {
          p_admin_user_id: string;
          p_challenge_id: string;
          p_code_hash: string;
          p_target_id: string;
          p_target_type: string;
        };
        Returns: boolean;
      };
      confirm_payment: {
        Args: { p_provider_reference: string; p_reference: string };
        Returns: boolean;
      };
      fail_payment: {
        Args: { p_reason: string; p_reference: string };
        Returns: undefined;
      };
    };
    Enums: {
      app_role: "student" | "landlord" | "admin";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["student", "landlord", "admin"],
    },
  },
} as const;
