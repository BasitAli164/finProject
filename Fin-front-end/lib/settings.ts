import { socket } from './socket';

export interface HotelInfo {
  name: string;
  address: string;
  phone: string;
  email: string;
  website?: string;
  logo?: string; // Added logo field

}

export interface PaymentSettings {
  acceptedPaymentMethods: string[];
  taxRate: number;
  additionalFees: { name: string; amount: number; type: string }[];
  invoicePrefix: string;
  invoiceFooter: string;
}

export interface AppSettings {
  payments: PaymentSettings;
  hotelInfo: HotelInfo;
}

export async function getSettings(): Promise<AppSettings> {
  return new Promise((resolve, reject) => {
    socket.emit('get_settings');
    const onData = (data: AppSettings) => {
      socket.off('settings_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('settings_error', onError);
      reject(err);
    };
    socket.on('settings_data', onData);
    socket.on('settings_error', onError);
    
  });
}

export async function updateSettings(data: any) {
  return new Promise((resolve, reject) => {
    socket.emit('update_settings', {data});
    const onData = (res: any) => {
      socket.off('settings_updated', onData);
      resolve(res);
    };
    const onError = (err: any) => {
      socket.off('settings_error', onError);
      reject(err);
    };
    socket.on('settings_updated', onData);
    socket.on('settings_error', onError);
  });
}

export async function getSetting(key: string) {
  return new Promise((resolve, reject) => {
    socket.emit('get_setting', { key });
    const onData = (data: any) => {
      socket.off('setting_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('settings_error', onError);
      reject(err);
    };
    socket.on('setting_data', onData);
    socket.on('settings_error', onError);
    
  });
}

export async function setSetting(key: string, value: any) {
  return new Promise((resolve, reject) => {
    socket.emit('set_setting', { key, value });
    const onData = (res: any) => {
      socket.off('setting_updated', onData);
      resolve(res);
    };
    const onError = (err: any) => {
      socket.off('settings_error', onError);
      reject(err);
    };
    socket.on('setting_updated', onData);
    socket.on('settings_error', onError);
  });
} 

export async function updateBillingSettings(data: any) {
  return new Promise((resolve, reject) => {
    socket.emit('update_billing_settings', data);
    const onData = (res: any) => {
      socket.off('billing_settings_updated', onData);
      resolve(res);
    };
    const onError = (err: any) => {
      socket.off('settings_error', onError);
      reject(err);
    };
    socket.on('billing_settings_updated', onData);
    socket.on('billing_settings_updated', () => console.log("billing settings updated"));
    socket.on('settings_error', onError);
  }); 
}

export async function getBillingSettings(): Promise<{
  acceptedPaymentMethods: string;
  taxRate: number;
  additionalFees: string;
  invoicePrefix: string;
  invoiceFooter: string;
  currency: string;
} | null> {
  return new Promise((resolve, reject) => {
    socket.emit('get_billing_settings');
    const onData = (data: any) => {
      socket.off('billing_settings_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('settings_error', onError);
      reject(err);
    };
    socket.on('billing_settings_data', onData);
    socket.on('settings_error', onError);
  });
}
export async function getOtaSettings(): Promise<[any]> {
  return new Promise((resolve, reject) => {
    socket.emit('get_ota_settings');
    const onData = (data: any) => {
      socket.off('ota_settings_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('settings_error', onError);
      reject(err);
    };
    socket.on('ota_settings_data', onData);
    socket.on('settings_error', onError);
  });
}

export async function updateOtaSettings( data: any) {
  return new Promise((resolve, reject) => {
    socket.emit('update_ota_settings', {data});
    const onData = (res: any) => {
      socket.off('ota_settings_updated', onData);
      resolve(res);
    };
    const onError = (err: any) => {
      socket.off('settings_error', onError);
      reject(err);
    };
    socket.on('ota_settings_updated', onData);
    socket.on('settings_error', onError);
  });
}

export async function getOtaPlatformSettings(): Promise<[any]> {
  return new Promise((resolve, reject) => {
    socket.emit('get_ota_platform_settings');
    const onData = (data: any) => {
      socket.off('ota_platform_settings_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('settings_error', onError);
      reject(err);
    };
    socket.on('ota_platform_settings_data', onData);
    socket.on('settings_error', onError);
  });
}

export async function updateOtaPlatformSettings(platform: Number, data: any) {
  return new Promise((resolve, reject) => {
    socket.emit('update_ota_platform_settings', platform, data);
    const onData = (res: any) => {
      socket.off('ota_platform_settings_updated', onData);
      resolve(res);
    };
    const onError = (err: any) => {
      socket.off('settings_error', onError);
      reject(err);
    };
    socket.on('ota_platform_settings_updated', onData);
    socket.on('settings_error', onError);
  });
}

export async function getNotifications(userId: number): Promise<[any]> {
  return new Promise((resolve, reject) => {
    socket.emit('get_notifications', userId);
    const onData = (data: any) => {
      socket.off('notifications_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('settings_error', onError);
      reject(err);
    };
    socket.on('notifications_data', onData);
    socket.on('settings_error', onError);
  });
}