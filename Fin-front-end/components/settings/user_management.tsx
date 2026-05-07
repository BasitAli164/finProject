import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card";
import { Input } from "../ui/input";
import { UserManagementTable } from "./user-management-table";
import { createUser, deleteUser, getUsers, updateUser } from "@/lib/users";
import { toast } from "../ui/use-toast";
import {
  assignRolePermissions,
  createRole,
  deleteRole,
  getPermissions,
  getRoles,
  Permission,
  updateRole,
} from "@/lib/roles";
import { Button } from "../ui/button";
import { RequirePermission } from "../RequirePermission";
import { RoleManagementTable } from "./role-management-form";

// Simple MultiSelect component for permissions
function MultiSelect({
  options,
  value,
  onChange,
  placeholder,
}: {
  options: string[];
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  return (
    <div className="mb-2">
      <label className="block text-sm font-medium mb-1">Permissions</label>
      <select
        multiple
        className="w-full border rounded p-2"
        value={value}
        onChange={(e) => {
          const selected: string[] = Array.from(e.target.selectedOptions).map(
            (o) => o.value
          );
          onChange(selected);
        }}
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      {placeholder && value.length === 0 && (
        <div className="text-xs text-muted-foreground">{placeholder}</div>
      )}
    </div>
  );
}

// Fix roleForm type

type RoleForm = { name: string; permissions: string[] };

function UserManagement() {
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [editingRole, setEditingRole] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [userForm, setUserForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "",
  });
  const [roleForm, setRoleForm] = useState<RoleForm>({
    name: "",
    permissions: [],
  });
  const [allPermissions, setAllPermissions] = useState<string[]>([]);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getUsers().then((u: any[] = []) => u as any[]),
      getRoles().then((r: any[] = []) => r as any[]),
      getPermissions().then((perms: Permission[] = []) => perms as Permission[]),
    ])
      .then(([usersData, rolesData, perms]: [any, any, any]) => {
        if (usersData) {
          setUsers(usersData);
        }
        if (rolesData) {
          setRoles(rolesData);
        }
        setAllPermissions((perms || []).map((p: any) => p.name));
      })
      .catch(() => toast({ title: "Error", description: "Failed to load users and roles", variant: "destructive" }))
      .finally(() => setLoading(false));
  }, []);

  const handleAddUser = () => {
    setEditingUser(null);
    setUserForm({ name: "", email: "", password: "", role: "" });
    setUserModalOpen(true);
  };
  const handleEditUser = (user: any) => {
    setEditingUser(user);
    setUserForm({
      name: user.name,
      email: user.email,
      password: "",
      role: user.role?.name,
    });
    setUserModalOpen(true);
  };
  const handleDeleteUser = async (user: any) => {
    await deleteUser(user.id);
    setUsers((await getUsers()) as any[]);
    toast({ title: "User deleted" });
  };
  const handleUserFormChange = (e: any) => {
    setUserForm({ ...userForm, [e.target.name]: e.target.value });
  };
  const handleUserFormSubmit = async () => {
    if (editingUser) {
      await updateUser(editingUser.id, {
        name: userForm.name,
        email: userForm.email,
        role: userForm.role,
      });
      toast({ title: "User updated" });
    } else {
      await createUser(userForm);
      toast({ title: "User created" });
    }
    setUsers((await getUsers()) as any[]);
    setUserModalOpen(false);
  };

  const handleAddRole = () => {
    setEditingRole(null);
    setRoleForm({ name: "", permissions: [] });
    setRoleModalOpen(true);
  };
  const handleEditRole = (role: any) => {
    setEditingRole(role);
    setRoleForm({
      name: role.name,
      permissions: Array.isArray(role.permissions) ? role.permissions : [],
    });
    setRoleModalOpen(true);
  };
  const handleDeleteRole = async (role: any) => {
    await deleteRole(role.id);
    setRoles((await getRoles()) as any[]);
    toast({ title: "Role deleted" });
  };
  const handleRoleFormChange = (e: any) => {
    setRoleForm({ ...roleForm, [e.target.name]: e.target.value });
  };
  const handleRoleFormSubmit = async () => {
    if (editingRole) {
      await updateRole(editingRole.id, { name: roleForm.name });
      await assignRolePermissions(editingRole.id, roleForm.permissions);
      toast({ title: "Role updated" });
    } else {
      await createRole({
        name: roleForm.name,
        permissions: roleForm.permissions,
      });
      toast({ title: "Role created" });
    }
    setRoles((await getRoles()) as any[]);
    setRoleModalOpen(false);
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>User Management</CardTitle>
          <CardDescription>Manage users and their roles</CardDescription>
        </CardHeader>
        <CardContent>
          <UserManagementTable
            users={users}
            setNewUserOpen={setUserModalOpen}
            handleEdit={handleEditUser}
            handleDelete={handleDeleteUser}
          />
          {userModalOpen && (
            <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
              <div className="bg-white p-6 rounded shadow w-96">
                <h2 className="text-lg font-bold mb-2">
                  {editingUser ? "Edit User" : "Add User"}
                </h2>
                <Input
                  name="name"
                  placeholder="Name"
                  value={userForm.name}
                  onChange={handleUserFormChange}
                  className="mb-2"
                />
                <Input
                  name="email"
                  placeholder="Email"
                  value={userForm.email}
                  onChange={handleUserFormChange}
                  className="mb-2"
                />
                {!editingUser && (
                  <Input
                    name="password"
                    type="password"
                    placeholder="Password"
                    value={userForm.password}
                    onChange={handleUserFormChange}
                    className="mb-2"
                  />
                )}
                <select
                  name="role"
                  value={userForm.role}
                  onChange={handleUserFormChange}
                  className="mb-2 w-full border rounded p-2"
                >
                  <option value="">Select Role</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => setUserModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button onClick={handleUserFormSubmit}>
                    {editingUser ? "Update" : "Create"}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Role Management</CardTitle>
          <CardDescription>Manage roles and permissions</CardDescription>
        </CardHeader>
        <CardContent>
          <RoleManagementTable roles={roles} setNewRoleOpen={setRoleModalOpen} handleEdit={handleEditRole} handleDelete={handleDeleteRole} />
          {roleModalOpen && (
            <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
              <div className="bg-white p-6 rounded shadow w-96">
                <h2 className="text-lg font-bold mb-2">
                  {editingRole ? "Edit Role" : "Add Role"}
                </h2>
                <Input
                  name="name"
                  placeholder="Role Name"
                  value={roleForm.name}
                  onChange={handleRoleFormChange}
                  className="mb-2"
                />
                <MultiSelect
                  options={allPermissions}
                  value={roleForm.permissions}
                  onChange={(perms) =>
                    setRoleForm({ ...roleForm, permissions: perms })
                  }
                  placeholder="Select permissions"
                />
                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => setRoleModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button onClick={handleRoleFormSubmit}>
                    {editingRole ? "Update" : "Create"}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}

export default UserManagement;
