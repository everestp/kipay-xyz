export interface ApiKey {
  id: string;
  merchant_id: string;
  name: string;
  key_prefix: string;
  secret_key?: string;
  is_active: boolean;
  created_at: string;
}
