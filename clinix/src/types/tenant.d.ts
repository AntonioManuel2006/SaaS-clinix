export type Plan = 'trial' | 'basico' | 'pro' | 'pro_anual' | 'cancelled';

export interface Tenant {
  id: string;
  nombre: string;
  slug: string;
  schema_name: string;
  plan: Plan;
  email_contacto: string;
  telefono?: string;
  activo: boolean;
  stripe_customer_id?: string;
  stripe_sub_id?: string;
  trial_ends_at?: string;
  created_at: string;
  updated_at: string;
}
