import { RequirePermission } from "@/components/RequirePermission"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { UserManagementTable } from "@/components/settings/user-management-table"
import UserManagement from "./user_management"

export function SettingsTabs() {
  return (
    <Tabs defaultValue="general" className="space-y-4">
      <TabsList>
        <RequirePermission permission="view_settings">
          <TabsTrigger value="general">General</TabsTrigger>
        </RequirePermission>
        <RequirePermission permission="view_users">
          <TabsTrigger value="users">Users</TabsTrigger>
        </RequirePermission>
        <RequirePermission permission="view_roles">
          <TabsTrigger value="roles">Roles</TabsTrigger>
        </RequirePermission>
      </TabsList>

      {/*
      <RequirePermission permission="view_settings">
        <TabsContent value="general">
          <Card>
            <CardHeader>
              <CardTitle>General Settings</CardTitle>
              <CardDescription>Manage your hotel's general settings.</CardDescription>
            </CardHeader>
            <CardContent>
              <GeneralSettingsForm />
            </CardContent>
          </Card>
        </TabsContent>
      </RequirePermission>
      */}

      <RequirePermission permission="view_users">
        <TabsContent value="users">
          <Card>
            <CardHeader>
              <CardTitle>User Management</CardTitle>
              <CardDescription>Manage system users and their roles.</CardDescription>
            </CardHeader>
            <CardContent>
              <UserManagement />
            </CardContent>
          </Card>
        </TabsContent>
      </RequirePermission>

      {/*
      <RequirePermission permission="view_roles">
        <TabsContent value="roles">
          <Card>
            <CardHeader>
              <CardTitle>Role Management</CardTitle>
              <CardDescription>Configure roles and permissions.</CardDescription>
            </CardHeader>
            <CardContent>
              <RoleManagementTable />
            </CardContent>
          </Card>
        </TabsContent>
      </RequirePermission>
      */}
    </Tabs>
  )
} 