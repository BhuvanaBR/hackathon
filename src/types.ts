export type UserRole = 'citizen' | 'authority' | 'admin' | 'ngo';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  phoneNumber?: string;
  organization?: string;
  location?: string;
  district?: string;
  createdAt: any;
}
