
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router";
import { authClient } from "../auth/auth.client";
import { getCurrentAuthProfile } from "../services/auth.api";
import {
  ADMIN_ROLES,
  MANAGEMENT_ROLES,
  SYSTEM_ADMIN_ROLES,
  type KuberaUser,
} from "../types/api";
import { AuthContext } from "./auth-context";

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();

  const [user, setUser] = useState<KuberaUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshProfile = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const profile = await getCurrentAuthProfile();
      setUser(profile);
    } catch (err) {
      setUser(null);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to resolve your Kubera account.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const profile = await getCurrentAuthProfile();

        if (active) {
          setUser(profile);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setUser(null);
          setError(
            err instanceof Error
              ? err.message
              : "Unable to resolve your Kubera account.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authClient.signOut();
    } finally {
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  // Role identity
  const isSuperAdmin = user?.roles.includes("SUPER_ADMIN") ?? false;

  const isSystemAdmin = Boolean(
    user?.roles.some((role) => SYSTEM_ADMIN_ROLES.includes(role)),
  );

  // Backward compatibility: includes Club President.
  const isAdmin = Boolean(
    user?.roles.some((role) => ADMIN_ROLES.includes(role)),
  );

  const isClubPresident =
    user?.roles.includes("CLUB_PRESIDENT") ?? false;

  const isVicePresident =
    user?.roles.includes("VICE_PRESIDENT") ?? false;

  const isManagement = Boolean(
    user?.roles.some((role) => MANAGEMENT_ROLES.includes(role)),
  );

  // Administrative capabilities
  const canAccessAdminDashboard = isSystemAdmin;

  const canViewMembers = isManagement;
  const canManageMembers = isSystemAdmin;
  const canManageMemberRoles = isSystemAdmin;

  const canAssignAdmin = isSystemAdmin;
  const canAssignClubPresident = isSystemAdmin;
  const canAssignVicePresident = isSystemAdmin;

  const canAssignSuperAdmin = isSuperAdmin;
  const canRevokeSuperAdmin = isSuperAdmin;

  // Operational capabilities
  const canManageCategories = isAdmin;

  const canCreateStorageRack = isManagement;
  const canRetireStorageRack = isAdmin;
  const canDeleteStorageRack = isAdmin;

  const value = useMemo(
    () => ({
      user,
      loading,
      error,

      isSuperAdmin,
      isSystemAdmin,
      isAdmin,
      isClubPresident,
      isVicePresident,
      isManagement,

      canAccessAdminDashboard,
      canViewMembers,
      canManageMembers,
      canManageMemberRoles,
      canAssignAdmin,
      canAssignClubPresident,
      canAssignVicePresident,
      canAssignSuperAdmin,
      canRevokeSuperAdmin,

      canManageCategories,
      canCreateStorageRack,
      canRetireStorageRack,
      canDeleteStorageRack,

      refreshProfile,
      signOut,
    }),
    [
      user,
      loading,
      error,
      isSuperAdmin,
      isSystemAdmin,
      isAdmin,
      isClubPresident,
      isVicePresident,
      isManagement,
      canAccessAdminDashboard,
      canViewMembers,
      canManageMembers,
      canManageMemberRoles,
      canAssignAdmin,
      canAssignClubPresident,
      canAssignVicePresident,
      canAssignSuperAdmin,
      canRevokeSuperAdmin,
      canManageCategories,
      canCreateStorageRack,
      canRetireStorageRack,
      canDeleteStorageRack,
      refreshProfile,
      signOut,
    ],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
