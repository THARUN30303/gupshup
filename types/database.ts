export type Channel = "whatsapp" | "sms" | "email" | "web";

export type ConversationStatus = "open" | "pending" | "resolved";

export type MessageSender = "customer" | "agent";

export interface Customer {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  is_blocked: boolean;
  blocked_at: string | null;
  created_at: string;
}

export interface Conversation {
  id: string;
  customer_id: string;
  channel: Channel;
  status: ConversationStatus;
  assigned_to: string | null;
  last_message_at: string;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender: MessageSender;
  content: string;
  created_at: string;
}

export interface ConversationWithCustomer extends Conversation {
  customer: Customer;
  last_message_preview?: string | null;
  last_message_sender?: MessageSender | null;
}
