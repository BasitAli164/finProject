import api from "./axios";
import { socket } from './socket';

export async function getUsers(): Promise<any[]> {
  return new Promise((resolve, reject) => {
    socket.emit('get_users');
    const onData = (data: any[]) => {
      resolve(data);
      socket.off('users_data', onData);
    };
    const onError = (msg: string) => {
      reject(new Error(msg));
      socket.off('users_error', onError);
    };
    socket.on('users_data', onData);
    socket.on('users_error', onError);
    
  });
}

export async function createUser(data: { name: string; email: string; password: string; role: string }) {
  const res = await api.post("/api/users", data);
  return res.data;
}

export async function updateUser(id: string, data: any) {
  const res = await api.put(`/api/users/${id}`, data);
  return res.data;
}

export async function deleteUser(id: string) {
  const res = await api.delete(`/api/users/${id}`);
  return res.data;
}

export async function getNotifications(unreadOnly = false) {
  const res = await api.get(`/settings/notifications${unreadOnly ? '?unread=true' : ''}`);
  return res.data;
}

export async function markNotificationRead(id: number) {
  const res = await api.post(`/settings/notifications/${id}/read`);
  return res.data;
} 