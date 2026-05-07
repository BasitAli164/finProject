import api from "./axios";
import { socket } from './socket';

export interface Permission {
  id: number;
  name: string;
}

export async function getRoles(): Promise<any[]> {
  return new Promise((resolve, reject) => {
    socket.emit('get_roles');
    const onData = (data: any[]) => {
      resolve(data);
      socket.off('roles_data', onData);
    };
    const onError = (msg: string) => {
      reject(new Error(msg));
      socket.off('roles_error', onError);
    };
    socket.on('roles_data', onData);
    socket.on('roles_error', onError);
    setTimeout(() => {
      socket.off('roles_data', onData);
      socket.off('roles_error', onError);
      reject(new Error('Timeout while fetching roles'));
    }, 5000);
  });
}

export async function createRole(data: { name: string; permissions?: string[] }) {
  const res = await api.post("/api/admin/roles", data);
  return res.data;
}

export async function updateRole(id: number, data: { name: string }) {
  const res = await api.put(`/api/admin/roles/${id}`, data);
  return res.data;
}

export async function assignRolePermissions(id: number, permissions: string[]) {
  const res = await api.patch(`/api/admin/roles/${id}/permissions`, { permissions });
  return res.data;
}

export async function deleteRole(id: number) {
  const res = await api.delete(`/api/admin/roles/${id}`);
  return res.data;
}

export async function getPermissions(): Promise<Permission[]> {
  return new Promise((resolve, reject) => {
    socket.emit('get_permissions');
    const onData = (data: Permission[]) => {
      resolve(data);
      socket.off('permissions_data', onData);
    };
    const onError = (msg: string) => {
      reject(new Error(msg));
      socket.off('roles_error', onError);
    };
    socket.on('permissions_data', onData);
    socket.on('roles_error', onError);
    setTimeout(() => {
      socket.off('permissions_data', onData);
      socket.off('roles_error', onError);
      reject(new Error('Timeout while fetching permissions'));
    }, 5000);
  });
} 