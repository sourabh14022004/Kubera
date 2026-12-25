import { createContext, useContext } from "react";
import type { KuberaUser } from "../types/api";

export interface AuthContextValue {
  user: KuberaUser | null;
  loading: boolean;
  error: string | null;

  // Role identity
  isSuperAdmin: boolean;
  isSystemAdmin: boolean;
  isAdmin: boolean;
  isClubPresident: boolean;
  isVicePresident: boolean;
  isManagement: boolean;

  // Administrative capabilities
  canAccessAdminDashboard: boolean;
  canViewMembers: boolean;
  canManageMembers: boolean;
  canManageMemberRoles: boolean;
  canAssignAdmin: boolean;
  canAssignClubPresident: boolean;
  canAssignVicePresident: boolean;
  canAssignSuperAdmin: boolean;
  canRevokeSuperAdmin: boolean;

  // Operational capabilities
  canManageCategories: boolean;
  canCreateStorageRack: boolean;
  canRetireStorageRack: boolean;
  canDeleteStorageRack: boolean;

  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider.");
  }
  return ctx;
}
