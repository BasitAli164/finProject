import { RequirePermission } from "@/components/RequirePermission"
import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Plus, MoreVertical } from "lucide-react"
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table"

export function UserManagementTable({users, setNewUserOpen, handleEdit, handleDelete} : {users: any[], setNewUserOpen: any, handleEdit: any, handleDelete: any}) {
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
          <RequirePermission permission="edit_users">
            <Button onClick={() => setNewUserOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add User
            </Button>
          </RequirePermission>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{user.role.name}</TableCell>
                  <TableCell>{user.status}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <RequirePermission permission="edit_users">
                          <DropdownMenuItem onClick={() => handleEdit(user)}>
                            Edit User
                          </DropdownMenuItem>
                        </RequirePermission>
                        <RequirePermission permission="delete_users">
                          <DropdownMenuItem onClick={() => handleDelete(user)}>
                            Delete User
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