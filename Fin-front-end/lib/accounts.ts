import { socket } from './socket';

export function getTransactions(): Promise<any[]> {
  return new Promise((resolve, reject) => {
    socket.emit('get_transactions');
    const onData = (data: any[]) => {
      socket.off('transactions_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('accounts_error', onError);
      reject(err);
    };
    socket.on('transactions_data', onData);
    socket.on('accounts_error', onError);
  });
}

export function getExpenseData(params?: any): Promise<any[]> {
  return new Promise((resolve, reject) => {
    socket.emit('get_expenses', params);
    const onData = (data: any[]) => {
      socket.off('expenses_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('expenses_error', onError);
      reject(err);
    };
    socket.on('expenses_data', onData);
    socket.on('expenses_error', onError);
  });
}



export function getLiabilities(params?: any): Promise<any[]> {
  return new Promise((resolve, reject) => {
    socket.emit('get_liabilities', params);
    const onData = (data: any[]) => {
      socket.off('liabilities_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('liabilities_error', onError);
      reject(err);
    };
    socket.on('liabilities_data', onData);
    socket.on('liabilities_error', onError);
  });
}

export function getLiabilityBreakdown(): Promise<any[]> {
  return new Promise((resolve, reject) => {
    socket.emit('get_liability_breakdown');
    const onData = (data: any[]) => {
      socket.off('liability_breakdown_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('accounts_error', onError);
      reject(err);
    };
    socket.on('liability_breakdown_data', onData);
    socket.on('accounts_error', onError);
  });
} 

export function getDashboardStats(): Promise<any> {
  return new Promise((resolve, reject) => {
    socket.emit('get_accounts_dashboard_stats');
    const onData = (data: any) => {
      socket.off('dashboard_stats_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('accounts_error', onError);
      reject(err);
    };
    socket.on('dashboard_stats_data', onData);
    socket.on('accounts_error', onError);
  });
}

// ASSET CRUD
export function getAssets(params?: any) {
  return new Promise((resolve, reject) => {
    socket.emit('get_assets', params);
    const onData = (data: any[]) => {
      socket.off('assets_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('assets_error', onError);
      reject(err);
    };
    socket.on('assets_data', onData);
    socket.on('assets_error', onError);
  });
}
export function createAsset(data: any) {
  return new Promise((resolve, reject) => {
    socket.emit('create_asset', data);
    function onUpdate(payload: any) {
      if (payload.action === 'create') {
        socket.off('asset_updated', onUpdate);
        resolve(payload.asset);
      }
    }
    function onError(err: any) {
      socket.off('asset_updated', onUpdate);
      reject(err);
    }
    socket.on('asset_updated', onUpdate);
    socket.on('assets_error', onError);
  });
}
export function updateAsset(id: number, data: any) {
  return new Promise((resolve, reject) => {
    socket.emit('update_asset', { id, ...data });
    function onUpdate(payload: any) {
      if (payload.action === 'update') {
        socket.off('asset_updated', onUpdate);
        resolve(payload.asset);
      }
    }
    function onError(err: any) {
      socket.off('asset_updated', onUpdate);
      reject(err);
    }
    socket.on('asset_updated', onUpdate);
    socket.on('assets_error', onError);
  });
}
export function deleteAsset(id: number) {
  return new Promise((resolve, reject) => {
    socket.emit('delete_asset', id);
    function onUpdate(payload: any) {
      if (payload.action === 'delete' && payload.assetId === id) {
        socket.off('asset_updated', onUpdate);
        resolve(true);
      }
    }
    function onError(err: any) {
      socket.off('asset_updated', onUpdate);
      reject(err);
    }
    socket.on('asset_updated', onUpdate);
    socket.on('assets_error', onError);
  });
}

// OWNER EQUITY CRUD
export function getOwnerEquities(params?: any) {
  return new Promise((resolve, reject) => {
    socket.emit('get_owner_equities', params);
    const onData = (data: any[]) => {
      console.log('Raw ownerEquities data:', data);
      socket.off('owner_equities_data', onData);
      // Ensure each record has a value field for charting
      const formatted = data.map(eq => ({ ...eq, value: typeof eq.amount === 'number' ? eq.amount : Number(eq.amount) }));
      resolve(formatted);
    };
    const onError = (err: any) => {
      socket.off('owner_equities_error', onError);
      reject(err);
    };
    socket.on('owner_equities_data', onData);
    socket.on('owner_equities_error', onError);
  });
}
export function createOwnerEquity(data: any) {
  return new Promise((resolve, reject) => {
    socket.emit('create_owner_equity', data);
    const onUpdate = (payload: any) => {
      if (payload.action === 'create') {
        socket.off('owner_equity_updated', onUpdate);
        resolve(payload.equity);
      }
    };
    socket.on('owner_equity_updated', onUpdate);
  });
}
export function updateOwnerEquity(id: number, data: any) {
  return new Promise((resolve, reject) => {
    socket.emit('update_owner_equity', { id, ...data });
    const onUpdate = (payload: any) => {
      if (payload.action === 'update') {
        socket.off('owner_equity_updated', onUpdate);
        resolve(payload.equity);
      }
    };
    socket.on('owner_equity_updated', onUpdate);
  });
}
export function deleteOwnerEquity(id: number) {
  return new Promise((resolve, reject) => {
    socket.emit('delete_owner_equity', id);
    const onUpdate = (payload: any) => {
      if (payload.action === 'delete' && payload.equityId === id) {
        socket.off('owner_equity_updated', onUpdate);
        resolve(true);
      }
    };
    socket.on('owner_equity_updated', onUpdate);
  });
}

// CATEGORY CRUD
export function getCategories(type?: string) {
  return new Promise((resolve, reject) => {
    socket.emit('get_categories', type);
    const onData = (data: any[]) => {
      socket.off('categories_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('categories_error', onError);
      reject(err);
    };
    socket.on('categories_data', onData);
    socket.on('categories_error', onError);
  });
}
export function createCategory(data: any) {
  return new Promise((resolve, reject) => {
    socket.emit('create_category', data);
    const onUpdate = (payload: any) => {
      if (payload.action === 'create') {
        socket.off('category_updated', onUpdate);
        resolve(payload.category);
      }
    };
    socket.on('category_updated', onUpdate);
  });
}

// PAYMENT METHOD CRUD
export function getPaymentMethods() {
  return new Promise((resolve, reject) => {
    socket.emit('get_payment_methods');
    const onData = (data: any[]) => {
      socket.off('payment_methods_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('payment_methods_error', onError);
      reject(err);
    };
    socket.on('payment_methods_data', onData);
    socket.on('payment_methods_error', onError);
  });
}
export function createPaymentMethod(data: any) {
  return new Promise((resolve, reject) => {
    socket.emit('create_payment_method', data);
    const onUpdate = (payload: any) => {
      if (payload.action === 'create') {
        socket.off('payment_method_updated', onUpdate);
        resolve(payload.method);
      }
    };
    socket.on('payment_method_updated', onUpdate);
  });
}

export function getIncomeData(params?: any): Promise<any[]> {
  return new Promise((resolve, reject) => {
    console.log("params:",params)
    socket.emit('get_income_data', params);
    const onData = (data: any[]) => {
      console.log("Data from frontend: ",data)
      socket.off('income_data', onData);
      resolve(data);
    };
    const onError = (err: any) => {
      socket.off('accounts_error', onError);
      reject(err);
    };
    socket.on('income_data', onData);
    socket.on('accounts_error', onError);
  });
}
export function createIncome(data: any) {
  return new Promise((resolve, reject) => {
    let timeout = setTimeout(() => {
      socket.off('income_updated', onUpdate)
      socket.off('income_error', onError)
      reject(new Error('No response from server (timeout)'))
    }, 10000)
    function onUpdate(payload: any) {
      if (payload.action === 'create') {
        clearTimeout(timeout)
        socket.off('income_updated', onUpdate)
        socket.off('income_error', onError)
        resolve(payload.income)
      }
    }
    function onError(err: any) {
      clearTimeout(timeout)
      socket.off('income_updated', onUpdate)
      socket.off('income_error', onError)
      reject(err)
    }
    socket.on('income_updated', onUpdate)
    socket.on('income_error', onError)
    socket.emit('create_income', data)
  })
}

// lib/accounts.ts - Enhanced updateIncome function
export function updateIncome(id: number, data: any) {
  return new Promise((resolve, reject) => {
    let timeout = setTimeout(() => {
      socket.off('income_updated', onUpdate)
      socket.off('income_error', onError)
      reject(new Error('No response from server (timeout)'))
    }, 10000)
    
    function onUpdate(payload: any) {
      if (payload.action === 'update') {
        clearTimeout(timeout)
        socket.off('income_updated', onUpdate)
        socket.off('income_error', onError)
        console.log('Income updated successfully:', payload.income)
        resolve(payload.income)
      }
    }
    
    function onError(err: any) {
      clearTimeout(timeout)
      socket.off('income_updated', onUpdate)
      socket.off('income_error', onError)
      console.error('Error updating income:', err)
      reject(err)
    }
    
    socket.on('income_updated', onUpdate)
    socket.on('income_error', onError)
    
    console.log('Sending update request:', { id, ...data })
    socket.emit('update_income', { id, ...data })
  })
}

export function deleteIncome(id: number) {
  return new Promise((resolve, reject) => {
    let timeout = setTimeout(() => {
      socket.off('income_updated', onUpdate)
      socket.off('income_error', onError)
      reject(new Error('No response from server (timeout)'))
    }, 10000)
    function onUpdate(payload: any) {
      if (payload.action === 'delete' && payload.incomeId === id) {
        clearTimeout(timeout)
        socket.off('income_updated', onUpdate)
        socket.off('income_error', onError)
        resolve(true)
      }
    }
    function onError(err: any) {
      clearTimeout(timeout)
      socket.off('income_updated', onUpdate)
      socket.off('income_error', onError)
      reject(err)
    }
    socket.on('income_updated', onUpdate)
    socket.on('income_error', onError)
    socket.emit('delete_income', id)
  })
}

export function createExpense(data: any) {
  return new Promise((resolve, reject) => {
    socket.emit('create_expense', data);
    function onUpdate(payload: any) {
      if (payload.action === 'create') {
        socket.off('expense_updated', onUpdate);
        resolve(payload.expense);
      }
    }
    function onError(err: any) {
      socket.off('expense_updated', onUpdate);
      reject(err);
    }
    socket.on('expense_updated', onUpdate);
    socket.on('expenses_error', onError);
  });
}

export function updateExpense(id: number, data: any) {
  return new Promise((resolve, reject) => {
    socket.emit('update_expense', { id, ...data });
    function onUpdate(payload: any) {
      if (payload.action === 'update') {
        socket.off('expense_updated', onUpdate);
        resolve(payload.expense);
      }
    }
    function onError(err: any) {
      socket.off('expense_updated', onUpdate);
      reject(err);
    }
    socket.on('expense_updated', onUpdate);
    socket.on('expenses_error', onError);
  });
}

export function deleteExpense(id: number) {
  return new Promise((resolve, reject) => {
    socket.emit('delete_expense', id);
    function onUpdate(payload: any) {
      if (payload.action === 'delete' && payload.expenseId === id) {
        socket.off('expense_updated', onUpdate);
        resolve(true);
      }
    }
    function onError(err: any) {
      socket.off('expense_updated', onUpdate);
      reject(err);
    }
    socket.on('expense_updated', onUpdate);
    socket.on('expenses_error', onError);
  });
}

export function createLiability(data: any) {
  return new Promise((resolve, reject) => {
    socket.emit('create_liability', data);
    function onUpdate(payload: any) {
      if (payload.action === 'create') {
        socket.off('liability_updated', onUpdate);
        resolve(payload.liability);
      }
    }
    function onError(err: any) {
      socket.off('liability_updated', onUpdate);
      reject(err);
    }
    socket.on('liability_updated', onUpdate);
    socket.on('liabilities_error', onError);
  });
}

export function updateLiability(id: number, data: any) {
  return new Promise((resolve, reject) => {
    socket.emit('update_liability', { id, ...data });
    function onUpdate(payload: any) {
      if (payload.action === 'update') {
        socket.off('liability_updated', onUpdate);
        resolve(payload.liability);
      }
    }
    function onError(err: any) {
      socket.off('liability_updated', onUpdate);
      reject(err);
    }
    socket.on('liability_updated', onUpdate);
    socket.on('liabilities_error', onError);
  });
}

export function deleteLiability(id: number) {
  return new Promise((resolve, reject) => {
    socket.emit('delete_liability', id);
    function onUpdate(payload: any) {
      if (payload.action === 'delete' && payload.liabilityId === id) {
        socket.off('liability_updated', onUpdate);
        resolve(true);
      }
    }
    function onError(err: any) {
      socket.off('liability_updated', onUpdate);
      reject(err);
    }
    socket.on('liability_updated', onUpdate);
    socket.on('liabilities_error', onError);
  });
}