import keys from '@/data/keys';
import { socket } from './socket';

export async function getHotelInfo() {
  return new Promise((resolve, reject) => {
    socket.emit('get_hotel');
    const onData = (data: any) => {
      resolve(data);
      socket.off('hotel_data', onData);
    };
    const onError = (msg: string) => {
      reject(new Error(msg));
      socket.off('hotel_error', onError);
    };
    socket.on('hotel_data', onData);
    socket.on('hotel_error', onError);
    setTimeout(() => {
      socket.off('hotel_data', onData);
      socket.off('hotel_error', onError);
      reject(new Error('Timeout while fetching hotel info'));
    }, 5000);
  });
}

export async function updateHotelInfo(data: any) {
  return new Promise((resolve, reject) => {
    socket.emit('update_hotel', data);
    const onData = (updated: any) => {
      console.log(updated)
      resolve(updated);
      socket.off('hotel_updated', onData);
    };
    const onError = (msg: string) => {
      reject(new Error(msg));
      socket.off('hotel_error', onError);
    };
    socket.on('hotel_updated', onData);
    socket.on('hotel_error', onError);
    // setTimeout(() => {
    //   socket.off('hotel_updated', onData);
    //   socket.off('hotel_error', onError);
    //   reject(new Error('Timeout while updating hotel info'));
    // }, 5000);
  });
} 

export async function checkSubscription() {
  return new Promise((resolve, reject) => {
    socket.emit('check_subscription');
    const onData = (subscription: any) => {
      resolve({validity: 'active', subscription});
      socket.off('subscription_active', onData);
      console.log(subscription);
    };
    const onError = (msg: string) => {
      reject(new Error(msg));
      socket.off('subscription_error', onError);
    };
    const onExpired = (subscription: any) => {
      resolve({validity: 'expired', subscription});
      socket.off('subscription_expired', onExpired);
    };
    socket.on('subscription_active', onData);
    socket.on('subscription_error', onError);
    socket.on('subscription_expired', onExpired);
    
  });
}

export async function createSubscription(data: any) {
  const key = data.key.split('_')[0];
  const duration = data.key.split('_')[1];
  data.endDate = new Date(new Date().setMonth(new Date().getMonth() + parseInt(duration)));
  const validKeys = keys;
  if (!validKeys.includes(key)) {
    return Promise.reject(new Error('Invalid key provided'));
  }
  return new Promise((resolve, reject) => {
    socket.emit('create_subscription', data);
    const onData = (subscription: any) => {
      resolve(subscription);
      socket.off('subscription_created', onData);
    };
    const onError = (msg: string) => {
      reject(new Error(msg));
      socket.off('subscription_error', onError);
      console.log(msg);
    };
    socket.on('subscription_created', onData);
    socket.on('subscription_error', onError);
  });
}