import { RequirePermission } from "@/components/RequirePermission"
import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Plus, MoreVertical } from "lucide-react"
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table"

export function RoleManagementTable({roles, setNewRoleOpen, handleEdit, handleDelete} : {roles: any[], setNewRoleOpen: any, handleEdit: any, handleDelete: any}) {
  const [searchQuery, setSearchQuery] = useState("")

  return (
    <RequirePermission permission="view_users">
      <div className="space-y-4">
        <div className="flex justify-between">
          <div className="flex items-center gap-2">
            <Input
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-[300px]"
            />
          </div>
          <RequirePermission permission="edit_roles">
            <Button onClick={() => setNewRoleOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Role
            </Button>
          </RequirePermission>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Permissions</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roles.map((role: any) => (
                <TableRow key={role.id}>
                  <TableCell>{role.name}</TableCell>
                  <TableCell>{role.permissions}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <RequirePermission permission="edit_roles">
                          <DropdownMenuItem onClick={() => handleEdit(role)}>
                            Edit Role
                          </DropdownMenuItem>
                        </RequirePermission>
                        <RequirePermission permission="delete_roles">
                          <DropdownMenuItem onClick={() => handleDelete(role)}>
                            Delete Role
                          </DropdownMenuItem>
                        </RequirePermission>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* <NewUserDialog open={newUserOpen} onOpenChange={setNewUserOpen} /> */}
    </RequirePermission>
  )
} 