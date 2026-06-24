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
      audit_logs: {
        Row: {
          action: string
          after: Json | null
          before: Json | null
          created_at: string
          id: string
          record_id: string | null
          table_name: string
          user_id: string | null
        }
        Insert: {
          action: string
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: string
          record_id?: string | null
          table_name: string
          user_id?: string | null
        }
        Update: {
          action?: string
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: string
          record_id?: string | null
          table_name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      banners: {
        Row: {
          active: boolean
          button_link: string | null
          button_text: string | null
          created_at: string
          desktop_alt: string | null
          desktop_bucket: string | null
          desktop_filename: string | null
          desktop_mime_type: string | null
          desktop_path: string | null
          desktop_size: number | null
          ends_at: string | null
          id: string
          mobile_alt: string | null
          mobile_bucket: string | null
          mobile_filename: string | null
          mobile_mime_type: string | null
          mobile_path: string | null
          mobile_size: number | null
          placement: string | null
          sort_order: number
          starts_at: string | null
          subtitle: string | null
          title: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          button_link?: string | null
          button_text?: string | null
          created_at?: string
          desktop_alt?: string | null
          desktop_bucket?: string | null
          desktop_filename?: string | null
          desktop_mime_type?: string | null
          desktop_path?: string | null
          desktop_size?: number | null
          ends_at?: string | null
          id?: string
          mobile_alt?: string | null
          mobile_bucket?: string | null
          mobile_filename?: string | null
          mobile_mime_type?: string | null
          mobile_path?: string | null
          mobile_size?: number | null
          placement?: string | null
          sort_order?: number
          starts_at?: string | null
          subtitle?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          button_link?: string | null
          button_text?: string | null
          created_at?: string
          desktop_alt?: string | null
          desktop_bucket?: string | null
          desktop_filename?: string | null
          desktop_mime_type?: string | null
          desktop_path?: string | null
          desktop_size?: number | null
          ends_at?: string | null
          id?: string
          mobile_alt?: string | null
          mobile_bucket?: string | null
          mobile_filename?: string | null
          mobile_mime_type?: string | null
          mobile_path?: string | null
          mobile_size?: number | null
          placement?: string | null
          sort_order?: number
          starts_at?: string | null
          subtitle?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      brands: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          id: string
          logo_alt: string | null
          logo_bucket: string | null
          logo_filename: string | null
          logo_mime_type: string | null
          logo_path: string | null
          logo_size: number | null
          name: string
          slug: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          logo_alt?: string | null
          logo_bucket?: string | null
          logo_filename?: string | null
          logo_mime_type?: string | null
          logo_path?: string | null
          logo_size?: number | null
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          logo_alt?: string | null
          logo_bucket?: string | null
          logo_filename?: string | null
          logo_mime_type?: string | null
          logo_path?: string | null
          logo_size?: number | null
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          id: string
          image_alt: string | null
          image_bucket: string | null
          image_filename: string | null
          image_mime_type: string | null
          image_path: string | null
          image_size: number | null
          name: string
          parent_id: string | null
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          image_alt?: string | null
          image_bucket?: string | null
          image_filename?: string | null
          image_mime_type?: string | null
          image_path?: string | null
          image_size?: number | null
          name: string
          parent_id?: string | null
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          image_alt?: string | null
          image_bucket?: string | null
          image_filename?: string | null
          image_mime_type?: string | null
          image_path?: string | null
          image_size?: number | null
          name?: string
          parent_id?: string | null
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          active: boolean
          code: string
          created_at: string
          ends_at: string | null
          id: string
          max_uses: number | null
          min_order_value: number | null
          starts_at: string | null
          type: Database["public"]["Enums"]["coupon_type"]
          updated_at: string
          uses_count: number
          value: number
        }
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          ends_at?: string | null
          id?: string
          max_uses?: number | null
          min_order_value?: number | null
          starts_at?: string | null
          type: Database["public"]["Enums"]["coupon_type"]
          updated_at?: string
          uses_count?: number
          value?: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          ends_at?: string | null
          id?: string
          max_uses?: number | null
          min_order_value?: number | null
          starts_at?: string | null
          type?: Database["public"]["Enums"]["coupon_type"]
          updated_at?: string
          uses_count?: number
          value?: number
        }
        Relationships: []
      }
      customer_addresses: {
        Row: {
          cep: string | null
          city: string | null
          complement: string | null
          created_at: string
          customer_id: string
          id: string
          is_default: boolean
          name: string | null
          neighborhood: string | null
          number: string | null
          phone: string | null
          state: string | null
          street: string | null
          updated_at: string
        }
        Insert: {
          cep?: string | null
          city?: string | null
          complement?: string | null
          created_at?: string
          customer_id: string
          id?: string
          is_default?: boolean
          name?: string | null
          neighborhood?: string | null
          number?: string | null
          phone?: string | null
          state?: string | null
          street?: string | null
          updated_at?: string
        }
        Update: {
          cep?: string | null
          city?: string | null
          complement?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          is_default?: boolean
          name?: string | null
          neighborhood?: string | null
          number?: string | null
          phone?: string | null
          state?: string | null
          street?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_addresses_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_group_members: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          customer_id: string
          group_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          customer_id: string
          group_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          customer_id?: string
          group_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_group_members_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "customer_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_groups: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      customer_notes: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          customer_id: string
          id: string
          updated_at: string
        }
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          customer_id: string
          id?: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          customer_id?: string
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_notes_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_tags: {
        Row: {
          created_at: string
          customer_id: string
          id: string
          tag: string
        }
        Insert: {
          created_at?: string
          customer_id: string
          id?: string
          tag: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          id?: string
          tag?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_tags_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          created_at: string
          document: string | null
          email: string | null
          id: string
          last_order_at: string | null
          name: string | null
          phone: string | null
          total_orders: number
          total_spent: number
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          document?: string | null
          email?: string | null
          id?: string
          last_order_at?: string | null
          name?: string | null
          phone?: string | null
          total_orders?: number
          total_spent?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          document?: string | null
          email?: string | null
          id?: string
          last_order_at?: string | null
          name?: string | null
          phone?: string | null
          total_orders?: number
          total_spent?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      feature_flags: {
        Row: {
          description: string | null
          enabled: boolean
          key: string
          updated_at: string
        }
        Insert: {
          description?: string | null
          enabled?: boolean
          key: string
          updated_at?: string
        }
        Update: {
          description?: string | null
          enabled?: boolean
          key?: string
          updated_at?: string
        }
        Relationships: []
      }
      home_settings: {
        Row: {
          daily_deals: Json
          footer: Json
          id: number
          menu: Json
          product_card: Json
          promo_bar: Json
          promo_strips: Json
          topbar: Json
          updated_at: string
        }
        Insert: {
          daily_deals?: Json
          footer?: Json
          id?: number
          menu?: Json
          product_card?: Json
          promo_bar?: Json
          promo_strips?: Json
          topbar?: Json
          updated_at?: string
        }
        Update: {
          daily_deals?: Json
          footer?: Json
          id?: number
          menu?: Json
          product_card?: Json
          promo_bar?: Json
          promo_strips?: Json
          topbar?: Json
          updated_at?: string
        }
        Relationships: []
      }
      integrations: {
        Row: {
          config: Json
          created_at: string
          enabled: boolean
          id: string
          last_connection_status: string | null
          last_connection_test: string | null
          last_error: string | null
          provider: Database["public"]["Enums"]["integration_provider"]
          sandbox: boolean
          updated_at: string
        }
        Insert: {
          config?: Json
          created_at?: string
          enabled?: boolean
          id?: string
          last_connection_status?: string | null
          last_connection_test?: string | null
          last_error?: string | null
          provider: Database["public"]["Enums"]["integration_provider"]
          sandbox?: boolean
          updated_at?: string
        }
        Update: {
          config?: Json
          created_at?: string
          enabled?: boolean
          id?: string
          last_connection_status?: string | null
          last_connection_test?: string | null
          last_error?: string | null
          provider?: Database["public"]["Enums"]["integration_provider"]
          sandbox?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      inventory_movements: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          product_id: string | null
          qty_delta: number
          reason: Database["public"]["Enums"]["inventory_reason"]
          variant_id: string | null
          variation_option_id: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          product_id?: string | null
          qty_delta: number
          reason: Database["public"]["Enums"]["inventory_reason"]
          variant_id?: string | null
          variation_option_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          product_id?: string | null
          qty_delta?: number
          reason?: Database["public"]["Enums"]["inventory_reason"]
          variant_id?: string | null
          variation_option_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_variation_option_id_fkey"
            columns: ["variation_option_id"]
            isOneToOne: false
            referencedRelation: "product_variation_options"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          image_snapshot: string | null
          name_snapshot: string
          order_id: string
          product_id: string | null
          quantity: number
          sku_snapshot: string | null
          total_price: number
          unit_price: number
          variant_id: string | null
          variation_option_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          image_snapshot?: string | null
          name_snapshot: string
          order_id: string
          product_id?: string | null
          quantity?: number
          sku_snapshot?: string | null
          total_price?: number
          unit_price?: number
          variant_id?: string | null
          variation_option_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          image_snapshot?: string | null
          name_snapshot?: string
          order_id?: string
          product_id?: string | null
          quantity?: number
          sku_snapshot?: string | null
          total_price?: number
          unit_price?: number
          variant_id?: string | null
          variation_option_id?: string | null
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
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variation_option_id_fkey"
            columns: ["variation_option_id"]
            isOneToOne: false
            referencedRelation: "product_variation_options"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_history: {
        Row: {
          changed_by: string | null
          created_at: string
          id: string
          new_status: Database["public"]["Enums"]["order_status"]
          note: string | null
          old_status: Database["public"]["Enums"]["order_status"] | null
          order_id: string
        }
        Insert: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_status: Database["public"]["Enums"]["order_status"]
          note?: string | null
          old_status?: Database["public"]["Enums"]["order_status"] | null
          order_id: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_status?: Database["public"]["Enums"]["order_status"]
          note?: string | null
          old_status?: Database["public"]["Enums"]["order_status"] | null
          order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          billing_address: Json | null
          coupon_code: string | null
          created_at: string
          customer_email: string | null
          customer_id: string | null
          customer_name: string | null
          customer_phone: string | null
          discount_total: number
          id: string
          metadata: Json
          notes: string | null
          number: string | null
          payment_method: Database["public"]["Enums"]["payment_method"] | null
          shipping_address: Json | null
          shipping_method: string | null
          shipping_total: number
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          updated_at: string
        }
        Insert: {
          billing_address?: Json | null
          coupon_code?: string | null
          created_at?: string
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          discount_total?: number
          id?: string
          metadata?: Json
          notes?: string | null
          number?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          shipping_address?: Json | null
          shipping_method?: string | null
          shipping_total?: number
          status?: Database["public"]["Enums"]["order_status"]
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Update: {
          billing_address?: Json | null
          coupon_code?: string | null
          created_at?: string
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          discount_total?: number
          id?: string
          metadata?: Json
          notes?: string | null
          number?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          shipping_address?: Json | null
          shipping_method?: string | null
          shipping_total?: number
          status?: Database["public"]["Enums"]["order_status"]
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      pages: {
        Row: {
          content: string | null
          created_at: string
          id: string
          og_alt: string | null
          og_bucket: string | null
          og_filename: string | null
          og_mime_type: string | null
          og_path: string | null
          og_size: number | null
          published: boolean
          seo_description: string | null
          seo_title: string | null
          slug: string
          title: string
          updated_at: string
        }
        Insert: {
          content?: string | null
          created_at?: string
          id?: string
          og_alt?: string | null
          og_bucket?: string | null
          og_filename?: string | null
          og_mime_type?: string | null
          og_path?: string | null
          og_size?: number | null
          published?: boolean
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          content?: string | null
          created_at?: string
          id?: string
          og_alt?: string | null
          og_bucket?: string | null
          og_filename?: string | null
          og_mime_type?: string | null
          og_path?: string | null
          og_size?: number | null
          published?: boolean
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      payment_settings: {
        Row: {
          boleto_enabled: boolean
          card_enabled: boolean
          id: number
          installments_enabled: boolean
          max_installments: number
          pix_enabled: boolean
          updated_at: string
        }
        Insert: {
          boleto_enabled?: boolean
          card_enabled?: boolean
          id?: number
          installments_enabled?: boolean
          max_installments?: number
          pix_enabled?: boolean
          updated_at?: string
        }
        Update: {
          boleto_enabled?: boolean
          card_enabled?: boolean
          id?: number
          installments_enabled?: boolean
          max_installments?: number
          pix_enabled?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      payment_transactions: {
        Row: {
          created_at: string
          event_type: string | null
          external_id: string | null
          id: string
          payment_id: string
          provider: string
          raw: Json
          status: string | null
        }
        Insert: {
          created_at?: string
          event_type?: string | null
          external_id?: string | null
          id?: string
          payment_id: string
          provider: string
          raw?: Json
          status?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string | null
          external_id?: string | null
          id?: string
          payment_id?: string
          provider?: string
          raw?: Json
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          checkout_url: string | null
          created_at: string
          external_id: string | null
          id: string
          method: Database["public"]["Enums"]["payment_method"] | null
          order_id: string
          provider: string
          qr_code: string | null
          qr_code_base64: string | null
          raw: Json
          status: string
          updated_at: string
        }
        Insert: {
          amount?: number
          checkout_url?: string | null
          created_at?: string
          external_id?: string | null
          id?: string
          method?: Database["public"]["Enums"]["payment_method"] | null
          order_id: string
          provider: string
          qr_code?: string | null
          qr_code_base64?: string | null
          raw?: Json
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          checkout_url?: string | null
          created_at?: string
          external_id?: string | null
          id?: string
          method?: Database["public"]["Enums"]["payment_method"] | null
          order_id?: string
          provider?: string
          qr_code?: string | null
          qr_code_base64?: string | null
          raw?: Json
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      product_attributes: {
        Row: {
          id: string
          name: string
          product_id: string
          sort_order: number
          value: string
        }
        Insert: {
          id?: string
          name: string
          product_id: string
          sort_order?: number
          value: string
        }
        Update: {
          id?: string
          name?: string
          product_id?: string
          sort_order?: number
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_attributes_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt_text: string | null
          bucket: string
          created_at: string
          filename: string | null
          id: string
          is_main: boolean
          mime_type: string | null
          path: string
          product_id: string
          size: number | null
          sort_order: number
        }
        Insert: {
          alt_text?: string | null
          bucket: string
          created_at?: string
          filename?: string | null
          id?: string
          is_main?: boolean
          mime_type?: string | null
          path: string
          product_id: string
          size?: number | null
          sort_order?: number
        }
        Update: {
          alt_text?: string | null
          bucket?: string
          created_at?: string
          filename?: string | null
          id?: string
          is_main?: boolean
          mime_type?: string | null
          path?: string
          product_id?: string
          size?: number | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variant_options: {
        Row: {
          option_id: string
          variant_id: string
        }
        Insert: {
          option_id: string
          variant_id: string
        }
        Update: {
          option_id?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variant_options_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "product_variation_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_variant_options_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          active: boolean
          barcode: string | null
          created_at: string
          height_cm: number | null
          id: string
          length_cm: number | null
          min_stock: number
          price: number | null
          price_delta: number
          product_id: string
          sku: string | null
          sort_order: number
          stock: number
          updated_at: string
          weight_grams: number | null
          width_cm: number | null
        }
        Insert: {
          active?: boolean
          barcode?: string | null
          created_at?: string
          height_cm?: number | null
          id?: string
          length_cm?: number | null
          min_stock?: number
          price?: number | null
          price_delta?: number
          product_id: string
          sku?: string | null
          sort_order?: number
          stock?: number
          updated_at?: string
          weight_grams?: number | null
          width_cm?: number | null
        }
        Update: {
          active?: boolean
          barcode?: string | null
          created_at?: string
          height_cm?: number | null
          id?: string
          length_cm?: number | null
          min_stock?: number
          price?: number | null
          price_delta?: number
          product_id?: string
          sku?: string | null
          sort_order?: number
          stock?: number
          updated_at?: string
          weight_grams?: number | null
          width_cm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variation_options: {
        Row: {
          active: boolean
          color_hex: string | null
          created_at: string
          id: string
          label: string
          price_delta: number
          sku: string | null
          sort_order: number
          stock: number
          value: string | null
          variation_id: string
        }
        Insert: {
          active?: boolean
          color_hex?: string | null
          created_at?: string
          id?: string
          label: string
          price_delta?: number
          sku?: string | null
          sort_order?: number
          stock?: number
          value?: string | null
          variation_id: string
        }
        Update: {
          active?: boolean
          color_hex?: string | null
          created_at?: string
          id?: string
          label?: string
          price_delta?: number
          sku?: string | null
          sort_order?: number
          stock?: number
          value?: string | null
          variation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variation_options_variation_id_fkey"
            columns: ["variation_id"]
            isOneToOne: false
            referencedRelation: "product_variations"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variations: {
        Row: {
          created_at: string
          id: string
          name: string
          product_id: string
          sort_order: number
          type: Database["public"]["Enums"]["variation_type"]
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          product_id: string
          sort_order?: number
          type?: Database["public"]["Enums"]["variation_type"]
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          product_id?: string
          sort_order?: number
          type?: Database["public"]["Enums"]["variation_type"]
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
      product_videos: {
        Row: {
          alt_text: string | null
          bucket: string
          created_at: string
          filename: string | null
          id: string
          is_main: boolean
          mime_type: string | null
          path: string
          product_id: string
          size: number | null
          sort_order: number
        }
        Insert: {
          alt_text?: string | null
          bucket: string
          created_at?: string
          filename?: string | null
          id?: string
          is_main?: boolean
          mime_type?: string | null
          path: string
          product_id: string
          size?: number | null
          sort_order?: number
        }
        Update: {
          alt_text?: string | null
          bucket?: string
          created_at?: string
          filename?: string | null
          id?: string
          is_main?: boolean
          mime_type?: string | null
          path?: string
          product_id?: string
          size?: number | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_videos_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          brand_id: string | null
          category_id: string | null
          compare_price: number | null
          created_at: string
          description: string | null
          featured: boolean
          height: number | null
          id: string
          length: number | null
          metadata: Json
          min_stock: number
          name: string
          new_product: boolean
          price: number
          sale_price: number | null
          seo_description: string | null
          seo_title: string | null
          short_description: string | null
          sku: string | null
          slug: string
          stock: number
          updated_at: string
          weight: number | null
          width: number | null
        }
        Insert: {
          active?: boolean
          brand_id?: string | null
          category_id?: string | null
          compare_price?: number | null
          created_at?: string
          description?: string | null
          featured?: boolean
          height?: number | null
          id?: string
          length?: number | null
          metadata?: Json
          min_stock?: number
          name: string
          new_product?: boolean
          price?: number
          sale_price?: number | null
          seo_description?: string | null
          seo_title?: string | null
          short_description?: string | null
          sku?: string | null
          slug: string
          stock?: number
          updated_at?: string
          weight?: number | null
          width?: number | null
        }
        Update: {
          active?: boolean
          brand_id?: string | null
          category_id?: string | null
          compare_price?: number | null
          created_at?: string
          description?: string | null
          featured?: boolean
          height?: number | null
          id?: string
          length?: number | null
          metadata?: Json
          min_stock?: number
          name?: string
          new_product?: boolean
          price?: number
          sale_price?: number | null
          seo_description?: string | null
          seo_title?: string | null
          short_description?: string | null
          sku?: string | null
          slug?: string
          stock?: number
          updated_at?: string
          weight?: number | null
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      seo_settings: {
        Row: {
          canonical_url: string | null
          id: number
          meta_description: string | null
          meta_title: string | null
          og_bucket: string | null
          og_path: string | null
          updated_at: string
        }
        Insert: {
          canonical_url?: string | null
          id?: number
          meta_description?: string | null
          meta_title?: string | null
          og_bucket?: string | null
          og_path?: string | null
          updated_at?: string
        }
        Update: {
          canonical_url?: string | null
          id?: number
          meta_description?: string | null
          meta_title?: string | null
          og_bucket?: string | null
          og_path?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      shipments: {
        Row: {
          created_at: string
          delivery_time: number | null
          external_id: string | null
          id: string
          label_bucket: string | null
          label_path: string | null
          label_url: string | null
          order_id: string
          price: number | null
          provider: string
          raw: Json
          service_name: string | null
          status: string
          tracking_code: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          delivery_time?: number | null
          external_id?: string | null
          id?: string
          label_bucket?: string | null
          label_path?: string | null
          label_url?: string | null
          order_id: string
          price?: number | null
          provider: string
          raw?: Json
          service_name?: string | null
          status?: string
          tracking_code?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          delivery_time?: number | null
          external_id?: string | null
          id?: string
          label_bucket?: string | null
          label_path?: string | null
          label_url?: string | null
          order_id?: string
          price?: number | null
          provider?: string
          raw?: Json
          service_name?: string | null
          status?: string
          tracking_code?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      shipping_settings: {
        Row: {
          free_shipping_min_value: number | null
          id: number
          local_pickup_enabled: boolean
          origin_cep: string | null
          updated_at: string
        }
        Insert: {
          free_shipping_min_value?: number | null
          id?: number
          local_pickup_enabled?: boolean
          origin_cep?: string | null
          updated_at?: string
        }
        Update: {
          free_shipping_min_value?: number | null
          id?: number
          local_pickup_enabled?: boolean
          origin_cep?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      stock_alerts: {
        Row: {
          created_at: string
          current_stock: number
          id: string
          min_stock: number
          product_id: string | null
          resolved: boolean
          resolved_at: string | null
          variation_option_id: string | null
        }
        Insert: {
          created_at?: string
          current_stock: number
          id?: string
          min_stock: number
          product_id?: string | null
          resolved?: boolean
          resolved_at?: string | null
          variation_option_id?: string | null
        }
        Update: {
          created_at?: string
          current_stock?: number
          id?: string
          min_stock?: number
          product_id?: string | null
          resolved?: boolean
          resolved_at?: string | null
          variation_option_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_alerts_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_alerts_variation_option_id_fkey"
            columns: ["variation_option_id"]
            isOneToOne: false
            referencedRelation: "product_variation_options"
            referencedColumns: ["id"]
          },
        ]
      }
      store_settings: {
        Row: {
          address: string | null
          cep: string | null
          city: string | null
          facebook_url: string | null
          favicon_bucket: string | null
          favicon_path: string | null
          id: number
          instagram_url: string | null
          logo_bucket: string | null
          logo_height: number
          logo_path: string | null
          state: string | null
          store_name: string | null
          support_email: string | null
          tiktok_url: string | null
          updated_at: string
          whatsapp: string | null
          youtube_url: string | null
        }
        Insert: {
          address?: string | null
          cep?: string | null
          city?: string | null
          facebook_url?: string | null
          favicon_bucket?: string | null
          favicon_path?: string | null
          id?: number
          instagram_url?: string | null
          logo_bucket?: string | null
          logo_height?: number
          logo_path?: string | null
          state?: string | null
          store_name?: string | null
          support_email?: string | null
          tiktok_url?: string | null
          updated_at?: string
          whatsapp?: string | null
          youtube_url?: string | null
        }
        Update: {
          address?: string | null
          cep?: string | null
          city?: string | null
          facebook_url?: string | null
          favicon_bucket?: string | null
          favicon_path?: string | null
          id?: number
          instagram_url?: string | null
          logo_bucket?: string | null
          logo_height?: number
          logo_path?: string | null
          state?: string | null
          store_name?: string | null
          support_email?: string | null
          tiktok_url?: string | null
          updated_at?: string
          whatsapp?: string | null
          youtube_url?: string | null
        }
        Relationships: []
      }
      system_errors: {
        Row: {
          context: Json | null
          id: string
          message: string | null
          occurred_at: string
          source: string | null
          stack: string | null
        }
        Insert: {
          context?: Json | null
          id?: string
          message?: string | null
          occurred_at?: string
          source?: string | null
          stack?: string | null
        }
        Update: {
          context?: Json | null
          id?: string
          message?: string | null
          occurred_at?: string
          source?: string | null
          stack?: string | null
        }
        Relationships: []
      }
      testimonials: {
        Row: {
          approved: boolean
          created_at: string
          id: string
          image_bucket: string | null
          image_path: string | null
          message: string
          name: string
          rating: number | null
          updated_at: string
        }
        Insert: {
          approved?: boolean
          created_at?: string
          id?: string
          image_bucket?: string | null
          image_path?: string | null
          message: string
          name: string
          rating?: number | null
          updated_at?: string
        }
        Update: {
          approved?: boolean
          created_at?: string
          id?: string
          image_bucket?: string | null
          image_path?: string | null
          message?: string
          name?: string
          rating?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      theme_settings: {
        Row: {
          accent_color: string
          background_color: string
          border_radius: string
          button_style: string
          card_style: string
          container_width: string
          font_family: string
          id: number
          primary_color: string
          secondary_color: string
          success_color: string
          text_color: string
          updated_at: string
        }
        Insert: {
          accent_color?: string
          background_color?: string
          border_radius?: string
          button_style?: string
          card_style?: string
          container_width?: string
          font_family?: string
          id?: number
          primary_color?: string
          secondary_color?: string
          success_color?: string
          text_color?: string
          updated_at?: string
        }
        Update: {
          accent_color?: string
          background_color?: string
          border_radius?: string
          button_style?: string
          card_style?: string
          container_width?: string
          font_family?: string
          id?: number
          primary_color?: string
          secondary_color?: string
          success_color?: string
          text_color?: string
          updated_at?: string
        }
        Relationships: []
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
      webhook_logs: {
        Row: {
          error: string | null
          event_type: string | null
          id: string
          payload: Json | null
          provider: string
          received_at: string
          status: string | null
        }
        Insert: {
          error?: string | null
          event_type?: string | null
          id?: string
          payload?: Json | null
          provider: string
          received_at?: string
          status?: string | null
        }
        Update: {
          error?: string | null
          event_type?: string | null
          id?: string
          payload?: Json | null
          provider?: string
          received_at?: string
          status?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_first_admin: { Args: never; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      recompute_customer_aggregates: {
        Args: { _customer_id: string }
        Returns: undefined
      }
      validate_coupon: {
        Args: { _code: string; _order_value?: number }
        Returns: {
          code: string
          reason: string
          type: Database["public"]["Enums"]["coupon_type"]
          valid: boolean
          value: number
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "manager" | "editor" | "customer"
      coupon_type: "percent" | "fixed" | "free_shipping"
      integration_provider: "mercadopago" | "melhorenvio" | "meta_pixel" | "ga4"
      inventory_reason: "sale" | "restock" | "adjustment" | "return" | "cancel"
      order_status:
        | "pending"
        | "paid"
        | "processing"
        | "shipped"
        | "delivered"
        | "canceled"
        | "refunded"
        | "payment_failed"
      payment_method: "pix" | "card" | "boleto" | "manual"
      variation_type: "color" | "size" | "voltage" | "material" | "custom"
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
      app_role: ["admin", "manager", "editor", "customer"],
      coupon_type: ["percent", "fixed", "free_shipping"],
      integration_provider: ["mercadopago", "melhorenvio", "meta_pixel", "ga4"],
      inventory_reason: ["sale", "restock", "adjustment", "return", "cancel"],
      order_status: [
        "pending",
        "paid",
        "processing",
        "shipped",
        "delivered",
        "canceled",
        "refunded",
        "payment_failed",
      ],
      payment_method: ["pix", "card", "boleto", "manual"],
      variation_type: ["color", "size", "voltage", "material", "custom"],
    },
  },
} as const
