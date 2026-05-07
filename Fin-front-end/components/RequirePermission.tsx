import React from "react";
import { useUser } from "@/contexts/user-context";

interface RequirePermissionProps {
  permission: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  mode?: "hide" | "disable";
}

/**
 * Usage:
 * <RequirePermission permission="edit_rooms">...</RequirePermission>
 * <RequirePermission permission="edit_rooms" fallback={<span>Not allowed</span>}>...</RequirePermission>
 * <RequirePermission permission="edit_rooms" mode="disable"><Button>Edit</Button></RequirePermission>
 */
export function RequirePermission({ permission, children, fallback = null, mode = "hide" }: RequirePermissionProps) {
  const { hasPermission } = useUser();
  const allowed = hasPermission(permission);

  if (allowed) return <>{children}</>;

  if (mode === "disable") {
    // Only try to clone if the child is a button, input, or has a 'disabled' prop
    if (
      React.isValidElement(children) &&
      (typeof children.type === "string" && ["button", "input", "select", "textarea"].includes(children.type))
    ) {
      return React.cloneElement(children as React.ReactElement<any>, { disabled: true });
    }
    // If not a valid element or not a disable-able element, just render fallback
    return fallback;
  }

  // mode === "hide" (default): hide children, show fallback if provided
  return fallback;
} 