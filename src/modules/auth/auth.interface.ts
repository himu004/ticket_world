export interface IUser {
  id: number;
  name: string;
  email: string;
  password: string;
  role: string;
  created_at: Date;
  updated_at: Date;
}

export interface ISignupPayload {
  name: string;
  email: string;
  password: string;
  role?: string;
}

export interface ILoginPayload {
  email: string;
  password: string;
}
