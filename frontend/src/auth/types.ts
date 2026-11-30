
export type UserRole =
  | "EMPLOYEE"
  | "MANAGER"
  | "APPROVER"
  | "FINANCE";


export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  manager_id: string | null;
}


export interface LoginRequest {
  email: string;
  password: string;
}


export interface LoginResponse {
  access_token: string;
  token_type: string;
}


export interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;

  login: (
    email: string,
    password: string
  ) => Promise<void>;

  logout: () => void;
}
