export interface SystemSettings {
  general: GeneralSettings
  rooms: RoomSettings
  reservations: ReservationSettings
  payments: PaymentSettings
  notifications: NotificationSettings
  integrations: IntegrationSettings
}

export interface GeneralSettings {
  hotelName: string
  address: string
  phone: string
  email: string
  website: string
  timezone: string
  currency: string
  dateFormat: string
  timeFormat: string
  logo: string
}

export interface RoomSettings {
  checkInTime: string
  checkOutTime: string
  lateCheckoutFee: number
  roomTypes: string[]
  amenities: string[]
  maintenanceStatuses: string[]
}

export interface ReservationSettings {
  minAdvanceBookingDays: number
  maxAdvanceBookingDays: number
  depositRequired: boolean
  depositPercentage: number
  cancellationPolicyDays: number
  cancellationFeePercentage: number
  allowOverbooking: boolean
  defaultStayLength: number
}

export interface PaymentSettings {
  acceptedPaymentMethods: string[]
  taxRate: number
  additionalFees: {
    name: string
    amount: number
    type: "fixed" | "percentage"
  }[]
  invoicePrefix: string
  invoiceFooter: string
}

export interface NotificationSettings {
  emailNotifications: boolean
  smsNotifications: boolean
  pushNotifications: boolean
  notificationEvents: {
    name: string
    email: boolean
    sms: boolean
    push: boolean
  }[]
}

export interface IntegrationSettings {
  paymentGateways: {
    name: string
    enabled: boolean
    apiKey: string
  }[]
  bookingChannels: {
    name: string
    enabled: boolean
    apiKey: string
  }[]
  emailService: {
    provider: string
    apiKey: string
    fromEmail: string
    fromName: string
  }
}

export const systemSettings: SystemSettings = {
  general: {
    hotelName: "Grand Hotel",
    address: "123 Main Street, Anytown, USA 12345",
    phone: "+1 (555) 123-4567",
    email: "info@grandhotel.com",
    website: "https://www.grandhotel.com",
    timezone: "America/New_York",
    currency: "USD",
    dateFormat: "MM/DD/YYYY",
    timeFormat: "12h",
    logo: "/logo.svg",
  },
  rooms: {
    checkInTime: "15:00",
    checkOutTime: "11:00",
    lateCheckoutFee: 50,
    roomTypes: ["Standard", "Deluxe", "Suite", "Presidential"],
    amenities: ["Wi-Fi", "TV", "Air Conditioning", "Mini Bar", "Safe", "Hairdryer", "Iron", "Coffee Maker"],
    maintenanceStatuses: ["Operational", "Minor Issues", "Major Issues", "Out of Order"],
  },
  reservations: {
    minAdvanceBookingDays: 0,
    maxAdvanceBookingDays: 365,
    depositRequired: true,
    depositPercentage: 30,
    cancellationPolicyDays: 2,
    cancellationFeePercentage: 50,
    allowOverbooking: false,
    defaultStayLength: 1,
  },
  payments: {
    acceptedPaymentMethods: ["Credit Card", "Debit Card", "Cash", "Bank Transfer", "PayPal"],
    taxRate: 8.5,
    additionalFees: [
      {
        name: "Resort Fee",
        amount: 25,
        type: "fixed",
      },
      {
        name: "Service Charge",
        amount: 10,
        type: "percentage",
      },
    ],
    invoicePrefix: "INV-",
    invoiceFooter: "Thank you for choosing Grand Hotel. We look forward to your next stay.",
  },
  notifications: {
    emailNotifications: true,
    smsNotifications: true,
    pushNotifications: false,
    notificationEvents: [
      {
        name: "Reservation Confirmation",
        email: true,
        sms: true,
        push: false,
      },
      {
        name: "Check-in Reminder",
        email: true,
        sms: true,
        push: false,
      },
      {
        name: "Check-out Reminder",
        email: true,
        sms: true,
        push: false,
      },
      {
        name: "Payment Confirmation",
        email: true,
        sms: false,
        push: false,
      },
      {
        name: "Cancellation Confirmation",
        email: true,
        sms: true,
        push: false,
      },
    ],
  },
  integrations: {
    paymentGateways: [
      {
        name: "Stripe",
        enabled: true,
        apiKey: "sk_test_*****",
      },
      {
        name: "PayPal",
        enabled: true,
        apiKey: "paypal_api_*****",
      },
    ],
    bookingChannels: [
      {
        name: "Booking.com",
        enabled: true,
        apiKey: "booking_api_*****",
      },
      {
        name: "Expedia",
        enabled: true,
        apiKey: "expedia_api_*****",
      },
      {
        name: "Airbnb",
        enabled: false,
        apiKey: "",
      },
    ],
    emailService: {
      provider: "SendGrid",
      apiKey: "sendgrid_api_*****",
      fromEmail: "reservations@grandhotel.com",
      fromName: "Grand Hotel Reservations",
    },
  },
}
