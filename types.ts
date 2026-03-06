
export interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  selected: boolean;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  password?: string;
  contacts: Contact[];
}

export interface AlertLog {
  id: string;
  timestamp: number;
  type: 'voice' | 'button';
  senderName: string;
  senderEmail: string;
  location: {
    lat: number;
    lng: number;
  };
  recipients: string[];
  messagePreview?: string;
  status: 'sent' | 'failed';
}
