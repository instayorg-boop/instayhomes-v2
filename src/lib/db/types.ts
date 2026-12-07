export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string;
          actor: string | null;
          area: string;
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
          created_at?: string;
          entity_id?: string;
          entity_label?: string;
          id?: never;
          reason?: string | null;
          summary?: string;
        };
        Relationships: [];
      };
      campuses: {
        Row: {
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
          created_at: string;
          details: string;
          id: string;
          listing_id: string;
          reason: string;
          status: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          details?: string;
          id?: string;
          listing_id: string;
          reason: string;
          status?: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          details?: string;
          id?: string;
          listing_id?: string;
          reason?: string;
          status?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "home_reports_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      landlords: {
        Row: {
          created_at: string;
          first_name: string;
          id: string;
          phone: string;
          photo: string;
          updated_at: string;
          whatsapp: string;
          years: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          first_name: string;
          id?: string;
          phone?: string;
          photo?: string;
          updated_at?: string;
          whatsapp?: string;
          years?: number;
        };
        Update: {
          created_at?: string;
          first_name?: string;
          id?: string;
          phone?: string;
          photo?: string;
          updated_at?: string;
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
      profiles: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          phone: string;
          university_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id: string;
          name?: string;
          phone?: string;
          university_id?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          phone?: string;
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
      [_ in never]: never;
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
