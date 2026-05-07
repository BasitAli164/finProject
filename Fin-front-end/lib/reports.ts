import api from "./axios";
import { socket } from './socket';

// Helper for timeout
function withTimeout<T>(promise: Promise<T>, ms = 5000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Timeout while fetching data')), ms);
    promise.then((v) => { clearTimeout(timeout); resolve(v); }, (e) => { clearTimeout(timeout); reject(e); });
  });
}

export function getFinancialReport(params?: any): Promise<any> {
  return withTimeout(new Promise((resolve, reject) => {
    const onData = (data: any) => {
      socket.off('financial_report_data', onData);
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('financial_report_data', onData);
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      reject(err);
    };
    socket.on('financial_report_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
    socket.emit('get_financial_report', params);
  }));
}

export function getOccupancyReport(params?: any): Promise<any> {
  return withTimeout(new Promise((resolve, reject) => {
    const onData = (data: any) => {
      socket.off('occupancy_report_data', onData);
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('occupancy_report_data', onData);
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      reject(err);
    };
    socket.on('occupancy_report_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
    socket.emit('get_occupancy_report', params);
  }));
}

export function getDashboardKPIs(): Promise<any> {
  return withTimeout(new Promise((resolve, reject) => {
    const onData = (data: any) => {
      socket.off('dashboard_kpis_data', onData);
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('dashboard_kpis_data', onData);
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      reject(err);
    };
    socket.on('dashboard_kpis_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
    socket.emit('get_dashboard_kpis');
  }));
}

export function getOccupancyTrends(params?: any): Promise<any> {
  return new Promise((resolve, reject) => {
    socket.emit('get_room_type_occupancy', params);
    const onData = (data: any) => {
      socket.off('room_type_occupancy_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      reject(err);
    };
    socket.on('room_type_occupancy_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
  });
}

export function getGuestSourceBreakdown(params?: any): Promise<any> {
  return new Promise((resolve, reject) => {
    socket.emit('get_guest_source_breakdown', params);
    const onData = (data: any) => {
      socket.off('guest_source_breakdown_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      reject(err);
    };
    socket.on('guest_source_breakdown_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
  });
}

export function getRoomTypeDistribution(params?: any): Promise<any> {
  return new Promise((resolve, reject) => {
    socket.emit('get_room_type_distribution', params);
    const onData = (data: any) => {
      socket.off('room_type_distribution_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      reject(err);
    };
    socket.on('room_type_distribution_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
  });
}

export function getSeasonalTrends(params?: any): Promise<any> {
  return new Promise((resolve, reject) => {
    socket.emit('get_seasonal_trends', params);
    const onData = (data: any) => {
      socket.off('seasonal_trends_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      reject(err);
    };
    socket.on('seasonal_trends_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
  });
}

export function getRoomTypeSeasonalTrends() : Promise<any> {
  return new Promise((resolve, reject) => {
    socket.emit('get_room_type_seasonal_trends');
    const onData = (data: any) => {
      socket.off('room_type_seasonal_trends_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      reject(err);
    };
    socket.on('room_type_seasonal_trends_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
  });
}

export function getGuestSatisfaction(params?: any): Promise<any> {
  return new Promise((resolve, reject) => {
    const onData = (data: any) => {
      socket.off('guest_satisfaction_data', onData);
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('guest_satisfaction_data', onData);
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      reject(err);
    };
    socket.on('guest_satisfaction_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
    socket.emit('get_guest_satisfaction', params);
  });
}

export function getBookingLeadtimeVsStay(params?: any): Promise<any> {
  return withTimeout(new Promise((resolve, reject) => {
    const onData = (data: any) => {
      socket.off('booking_leadtime_vs_stay_data', onData);
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('booking_leadtime_vs_stay_data', onData);
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      reject(err);
    };
    socket.on('booking_leadtime_vs_stay_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
    socket.emit('get_booking_leadtime_vs_stay', params);
  }));
}

export function getGuestDemographics(): Promise<any> {
  socket.emit('get_guest_demographics');
  return new Promise((resolve, reject) => {
    const onData = (data: any) => {
      socket.off('guest_demographics_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      reject(err);
    };
    socket.on('guest_demographics_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
  });
}

export function getRoomTypeOccupancy(): Promise<any> {
  return new Promise((resolve, reject) => {
    socket.emit('get_room_type_occupancy_trends');
    const onData = (data: any) => {
      socket.off('room_type_occupancy_trends_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      reject(err);
    };
    socket.on('room_type_occupancy_trends_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
  });
}

export function getBookingLeadTime(params?: any): Promise<any> {
  return withTimeout(new Promise((resolve, reject) => {
    const onData = (data: any) => {
      socket.off('booking_lead_time_data', onData);
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('booking_lead_time_data', onData);
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      reject(err);
    };
    socket.on('booking_lead_time_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
    socket.emit('get_booking_lead_time', params);
  }));
}

export function getLengthOfStay(params?: any): Promise<any> {
  return withTimeout(new Promise((resolve, reject) => {
    const onData = (data: any) => {
      socket.off('length_of_stay_data', onData);
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('length_of_stay_data', onData);
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      reject(err);
    };
    socket.on('length_of_stay_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
    socket.emit('get_length_of_stay', params);
  }));
}

export function getAnalyticsDashboard(): Promise<any> {
  return new Promise((resolve, reject) => {
    socket.emit('get_analytics_dashboard');
    const onData = (data: any) => {
      socket.off('analytics_dashboard_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      reject(err);
    };
    socket.on('analytics_dashboard_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
  });
}

export function getDashboardStats(params?: any): Promise<any> {
  return new Promise((resolve, reject) => {
    socket.emit('get_reports_dashboard_stats', params);
    const onData = (data: any) => {
      socket.off('reports_dashboard_stats_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      reject(err);
    };
    socket.on('reports_dashboard_stats_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
  });
}

export function getMonthlyFinancials(params?: any): Promise<any> {
  return new Promise((resolve, reject) => {
    socket.emit('get_monthly_financials', params);

    const onData = (data: any) => {
      console.log('Monthly financials data received:', data);
      socket.off('monthly_financials_data', onData);
      resolve(data);
    };
    
    const onError = (err: any) => {
      console.error('Error fetching monthly financials:', err);
      socket.off('accounts_error', onError);
      reject(err);
    };
    
    socket.on('monthly_financials_data', onData);
    socket.on('accounts_error', onError);
    
    // Add timeout
    setTimeout(() => {
      socket.off('monthly_financials_data', onData);
      socket.off('accounts_error', onError);
      reject(new Error('Timeout while fetching monthly financials'));
    }, 10000);
  });
}
export async function getExpenseBreakdown(params?: any): Promise<any> {
  return new Promise((resolve, reject) => {
    socket.emit('get_expense_breakdown', params);

    const onData = (data: any) => {
      socket.off('expense_breakdown_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      reject(err);
    };
    socket.on('expense_breakdown_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
  });
}

export async function getRevenueTrends(params?: any): Promise<any> {
  return new Promise((resolve, reject) => {
    socket.emit('get_revenue_trends', params);

    const onData = (data: any) => {
      socket.off('revenue_trends_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      reject(err);
    };
    socket.on('revenue_trends_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
  });
}

export function getRevenueExpensesTrend(params?: any): Promise<any> {
  return new Promise((resolve, reject) => {
    socket.emit('get_revenue_expenses_trend', params);

    const onData = (data: any) => {
      socket.off('revenue_expenses_trend_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      reject(err);
    };
    socket.on('revenue_expenses_trend_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
  });
} 

export async function fetchRevenueExpensesTrend (from: Date, to: Date): Promise<any> {
  return new Promise((resolve, reject) => {
    socket.emit('get_revenue_expenses_trend', { from: from.toISOString(), to: to.toISOString() });
    const onData = (data: any) => {
      socket.off('revenue_expenses_trend_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('financial_reports_error', onError);
      reject(err);
    };
    socket.on('revenue_expenses_trend_data', onData);
    socket.on('financial_reports_error', onError);
  });
};

export async function fetchBalanceSheet (date: Date): Promise<any> {
  return new Promise((resolve, reject) => {
    socket.emit('get_balance_sheet', { date: date.toISOString() });
    const onData = (data: any) => {
      socket.off('balance_sheet_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('financial_reports_error', onError);
      reject(err);
    };
    socket.on('balance_sheet_data', onData);
    socket.on('financial_reports_error', onError);
  });
};

export async function fetchCashFlow (from: Date, to: Date): Promise<any> {
  return new Promise((resolve, reject) => {
    socket.emit('getCashFlowStatement', { startDate: from.toISOString(), endDate: to.toISOString() });
    const onData = (data: any) => {
      socket.off('cashFlowStatement', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('cashFlowError', onError);
      reject(err);
    };
    socket.on('cashFlowStatement', onData);
    socket.on('cashFlowError', onError);
  });
};

export async function getProfitAndLoss(params?: any): Promise<any> {
  return new Promise((resolve, reject) => {
    socket.emit('get_profit_and_loss', params);
    const onData = (data: any) => {
      socket.off('profit_and_loss_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('accounts_error', onError);
      socket.off('reports_error', onError);
      reject(err);
    };
    socket.on('profit_and_loss_data', onData);
    socket.on('accounts_error', onError);
    socket.on('reports_error', onError);
  });
}