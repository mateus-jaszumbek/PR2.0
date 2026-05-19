export interface ICommunication {
  id: number;
  code: string;
  name: string;
  description: string;
  position: number;
  module: string;
  is_active: boolean;
  send_to_client: boolean;
  send_to_partner: boolean;
  send_to_responsible: boolean;
  is_whatsapp_active: boolean;
  is_email_active: boolean;
  is_notification_active: boolean;
  email_subject: string;
  email_body: string;
  whatsapp_body: string;
  notification_body: string;
  creator: number;
  created_at: string;
  updated_at: string;
}
