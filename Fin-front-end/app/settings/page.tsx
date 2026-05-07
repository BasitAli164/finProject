import RequireAuth from "@/components/RequireAuth";
import { SettingsDashboard } from "@/components/settings/settings-dashboard"

export default function SettingsPage() {
  return (
    <RequireAuth>
      <SettingsDashboard />
    </RequireAuth>
  );
}
