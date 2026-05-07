import { socket } from './socket';

export async function login(email: string, password: string) {
  return new Promise((resolve, reject) => {
    socket.emit('login', { email, password });
    const onData = (data: any) => {
      if (typeof window !== "undefined") {
        localStorage.setItem("token", data.token);
        document.cookie = `token=${data.token}; path=/;`;
      }
      socket.off('login_success', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('login_error', onError);
      reject(err);
    };
    socket.on('login_success', onData);
    socket.on('login_error', onError);
  });
}

export function logout() {
  console.log("Logout")
  if (typeof window !== "undefined") {
    localStorage.removeItem("token");
    document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  }
}

export async function register(data: { name: string; email: string; password: string; role?: string, plan: string; hotelName: string }) {
  return new Promise((resolve, reject) => {
    socket.emit('register', data);
    const onData = (res: any) => {
      socket.off('register_success', onData);
      resolve(res);
      console.log(res)
    };
    const onError = (err: any) => {
      socket.off('register_error', onError);
      reject(err);
    };
    socket.on('register_success', onData);
    socket.on('register_error', onError);
  });
}

export async function getMe() {
  return new Promise((resolve, reject) => {
    socket.emit('get_me');
    const onData = (data: any) => {
      socket.off('me_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('me_error', onError);
      reject(err);
    };
    socket.on('me_data', onData);
    socket.on('me_error', onError);
  });
} 