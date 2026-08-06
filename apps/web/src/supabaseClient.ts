import { apiRequest } from './api/apiClient';

class QueryBuilder {
  private table: string;
  private filters: { type: string; col: string; val: any }[] = [];
  private limitVal?: number;
  private isSingle = false;
  private isMaybeSingle = false;
  private action?: 'select' | 'insert' | 'update' | 'delete';
  private actionData: any = null;

  constructor(table: string) {
    this.table = table;
  }

  select(columns = '*') {
    this.action = 'select';
    return this;
  }

  insert(data: any) {
    this.action = 'insert';
    this.actionData = data;
    return this;
  }

  upsert(data: any) {
    this.action = 'insert';
    this.actionData = data;
    return this;
  }

  update(data: any) {
    this.action = 'update';
    this.actionData = data;
    return this;
  }

  delete() {
    this.action = 'delete';
    return this;
  }

  eq(col: string, val: any) {
    this.filters.push({ type: 'eq', col, val });
    return this;
  }

  neq(col: string, val: any) {
    this.filters.push({ type: 'neq', col, val });
    return this;
  }

  not(col: string, operator: string, val: any) {
    this.filters.push({ type: 'neq', col, val });
    return this;
  }

  ilike(col: string, val: string) {
    this.filters.push({ type: 'eq', col, val });
    return this;
  }

  in(col: string, val: any[]) {
    this.filters.push({ type: 'in', col, val });
    return this;
  }

  limit(val: number) {
    this.limitVal = val;
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }

  maybeSingle() {
    this.isMaybeSingle = true;
    return this;
  }

  async execute() {
    try {
      let data: any = null;

      if (this.action === 'select') {
        if (this.table === 'restaurants') {
          data = await apiRequest('/restaurants/me');
          if (!Array.isArray(data)) data = [data];
        } else if (this.table === 'branches') {
          data = await apiRequest('/restaurants/branches');
        } else if (this.table === 'restaurant_tables') {
          data = await apiRequest('/tables');
        } else if (this.table === 'menu_categories') {
          data = await apiRequest('/menus/categories');
        } else if (this.table === 'menu_items') {
          data = await apiRequest('/menus/items');
        } else if (this.table === 'table_sessions') {
          const tableFilter = this.filters.find(f => f.col === 'table_id');
          if (tableFilter) {
            try {
              data = await apiRequest(`/tables/${tableFilter.val}/session`);
              data = data ? [data] : [];
            } catch (e) {
              data = [];
            }
          } else {
            data = [];
          }
        } else if (this.table === 'orders') {
          data = await apiRequest('/orders');
        } else if (this.table === 'payment_transactions') {
          const sessionFilter = this.filters.find(f => f.col === 'session_id');
          if (sessionFilter) {
            data = await apiRequest(`/payments/session/${sessionFilter.val}`);
          } else {
            data = [];
          }
        } else if (this.table === 'profiles') {
          data = [];
        } else {
          data = [];
        }

        for (const f of this.filters) {
          if (Array.isArray(data)) {
            if (f.type === 'eq') {
              data = data.filter((item: any) => item[f.col] === f.val || item[this.toCamelCase(f.col)] === f.val);
            } else if (f.type === 'neq') {
              data = data.filter((item: any) => item[f.col] !== f.val && item[this.toCamelCase(f.col)] !== f.val);
            }
          }
        }
      } else if (this.action === 'insert') {
        const payload = Array.isArray(this.actionData) ? this.actionData[0] : this.actionData;

        if (this.table === 'orders') {
          const mappedPayload = {
            sessionId: payload.session_id,
            tableId: payload.table_id,
            items: payload.items || [],
            source: payload.source || 'Customer QR',
          };
          data = await apiRequest('/orders', {
            method: 'POST',
            body: JSON.stringify(mappedPayload),
          });
        } else if (this.table === 'payment_transactions') {
          const mappedPayload = {
            sessionId: payload.session_id,
            orderId: payload.order_id,
            amount: payload.amount,
            method: payload.method,
            gateway: payload.gateway,
            transactionId: payload.transaction_id,
          };
          data = await apiRequest('/payments', {
            method: 'POST',
            body: JSON.stringify(mappedPayload),
          });
        } else if (this.table === 'table_sessions') {
          const mappedPayload = {
            id: payload.id,
            sessionToken: payload.session_token,
            customerName: payload.customer_name,
            customerPhone: payload.customer_phone,
          };
          data = await apiRequest(`/tables/${payload.table_id}/session`, {
            method: 'POST',
            body: JSON.stringify(mappedPayload),
          });
        } else if (this.table === 'audit_logs') {
          data = await apiRequest('/audit', {
            method: 'POST',
            body: JSON.stringify(payload),
          }).catch(() => ({}));
        }
      } else if (this.action === 'update') {
        const idFilter = this.filters.find(f => f.col === 'id');
        const payload = this.actionData;

        if (this.table === 'restaurant_tables' && idFilter) {
          const mappedPayload = {
            status: payload.status,
          };
          data = await apiRequest(`/tables/${idFilter.val}`, {
            method: 'PUT',
            body: JSON.stringify(mappedPayload),
          });
        } else if (this.table === 'order_items' && idFilter) {
          data = await apiRequest(`/orders/items/${idFilter.val}`, {
            method: 'PUT',
            body: JSON.stringify({ quantity: payload.quantity }),
          }).catch(() => ({}));
        } else if (this.table === 'restaurants' && idFilter) {
          data = await apiRequest('/restaurants/me', {
            method: 'PUT',
            body: JSON.stringify(payload),
          });
        }
      } else if (this.action === 'delete') {
        const idFilter = this.filters.find(f => f.col === 'id');
        if (this.table === 'restaurant_tables' && idFilter) {
          data = await apiRequest(`/tables/${idFilter.val}`, { method: 'DELETE' }).catch(() => ({}));
        } else if (this.table === 'menu_items' && idFilter) {
          data = await apiRequest(`/menus/items/${idFilter.val}`, { method: 'DELETE' }).catch(() => ({}));
        }
      }

      if (this.isSingle || this.isMaybeSingle) {
        data = Array.isArray(data) ? (data[0] || null) : data;
      }

      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: { message: e.message } };
    }
  }

  then(onfulfilled?: (value: any) => any, onrejected?: (reason: any) => any) {
    return this.execute().then(onfulfilled, onrejected);
  }

  private toCamelCase(str: string): string {
    return str.replace(/([-_][a-z])/g, group =>
      group.toUpperCase().replace('-', '').replace('_', '')
    );
  }
}

const mockChannel = {
  on: (event: string, filter: any, callback?: any) => {
    return mockChannel;
  },
  subscribe: () => {
    return mockChannel;
  }
};

export const supabase = {
  from: (table: string) => {
    return new QueryBuilder(table);
  },
  channel: (name: string) => {
    return mockChannel;
  },
  removeChannel: async (channel?: any) => {},
  auth: {
    signInWithPassword: async ({ email, password }: any) => {
      try {
        const res = await apiRequest('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        localStorage.setItem('access_token', res.accessToken);
        localStorage.setItem('refresh_token', res.refreshToken);
        return { data: { user: { id: res.user.id, email: res.user.email, user_metadata: res.user } }, error: null };
      } catch (e: any) {
        return { data: { user: null }, error: { message: e.message } };
      }
    },
    signUp: async ({ email, password, options }: any) => {
      try {
        const meta = options?.data || {};
        const res = await apiRequest('/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            email,
            password,
            fullName: meta.fullName,
            phone: meta.phone,
            role: 'restaurant_admin',
          }),
        });
        return { data: { user: { id: res.id, email: res.email, user_metadata: res } }, error: null };
      } catch (e: any) {
        return { data: { user: null }, error: { message: e.message } };
      }
    },
    signOut: async () => {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      return { error: null };
    },
    updateUser: async (attributes?: any) => {
      return { data: { user: {} }, error: null };
    }
  }
};

export function createClient(url: string, key: string, options?: any) {
  return supabase;
}
