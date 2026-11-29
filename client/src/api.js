const API_BASE = '/api';

function getAuthHeader(token) {
  const activeToken = token || localStorage.getItem('menu_app_token') || localStorage.getItem('menu_app_admin_token');
  return activeToken ? { Authorization: `Bearer ${activeToken}` } : {};
}

function getCustomerAuthHeader() {
  const token = localStorage.getItem('bistro_customer_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function getStaffAuthHeader() {
  const token = localStorage.getItem('bistro_staff_token') || localStorage.getItem('menu_app_admin_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handleResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errorMsg = data.error || `HTTP error! status: ${response.status}`;
    const err = new Error(errorMsg);
    err.status = response.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  // Public Menu
  async getDishes(category = null, token = null) {
    let url = `${API_BASE}/dishes`;
    if (category && category !== 'All') {
      url += `?category=${encodeURIComponent(category)}`;
    }
    const res = await fetch(url, {
      headers: {
        ...getAuthHeader(token)
      }
    });
    return handleResponse(res);
  },

  // Public Online Food Order Placement (attaches customer token if logged in)
  async placeOrder(orderPayload) {
    const customerToken = localStorage.getItem('bistro_customer_token');
    const headers = { 'Content-Type': 'application/json' };
    if (customerToken) {
      headers['Authorization'] = `Bearer ${customerToken}`;
    }

    const res = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers,
      body: JSON.stringify(orderPayload)
    });
    return handleResponse(res);
  },

  async submitBooking(payload) {
    return this.placeOrder(payload);
  },

  // Public Order Status Lookup
  async getPublicOrder(reference) {
    const res = await fetch(`${API_BASE}/orders/public/${encodeURIComponent(reference)}`);
    return handleResponse(res);
  },

  async getPublicBooking(reference) {
    return this.getPublicOrder(reference);
  },

  // Digital PDF Receipt & Invoice URLs
  getReceiptUrl(reference) {
    return `${API_BASE}/orders/public/${encodeURIComponent(reference)}/receipt`;
  },

  getOrderReceiptUrl(id) {
    return `${API_BASE}/orders/${encodeURIComponent(id)}/receipt`;
  },

  // ==========================================
  // CUSTOMER ACCOUNT APIS
  // ==========================================
  async customerRegister(userData) {
    const res = await fetch(`${API_BASE}/auth/customer/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    return handleResponse(res);
  },

  async customerLogin(email, password) {
    const res = await fetch(`${API_BASE}/auth/customer/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return handleResponse(res);
  },

  async customerGetMe() {
    const res = await fetch(`${API_BASE}/auth/customer/me`, {
      headers: getCustomerAuthHeader()
    });
    return handleResponse(res);
  },

  async getCustomerOrders() {
    const res = await fetch(`${API_BASE}/orders/customer/orders`, {
      headers: getCustomerAuthHeader()
    });
    return handleResponse(res);
  },

  // ==========================================
  // STAFF / KITCHEN / ADMIN AUTH
  // ==========================================
  async staffLogin(email, password) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return handleResponse(res);
  },

  async login(email, password) {
    return this.staffLogin(email, password);
  },

  async getStaffMe(token) {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: token ? { Authorization: `Bearer ${token}` } : getStaffAuthHeader()
    });
    return handleResponse(res);
  },

  async getMe(token) {
    return this.getStaffMe(token);
  },

  // ==========================================
  // DISH MANAGEMENT (ADMIN ONLY)
  // ==========================================
  async addDish(dishData, token) {
    const res = await fetch(`${API_BASE}/dishes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : getStaffAuthHeader())
      },
      body: JSON.stringify(dishData)
    });
    return handleResponse(res);
  },

  async updateDish(dishId, dishData, token) {
    const res = await fetch(`${API_BASE}/dishes/${dishId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : getStaffAuthHeader())
      },
      body: JSON.stringify(dishData)
    });
    return handleResponse(res);
  },

  async toggleDishAvailability(dishId, isAvailable, token) {
    const res = await fetch(`${API_BASE}/dishes/${dishId}/availability`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : getStaffAuthHeader())
      },
      body: JSON.stringify({ is_available: isAvailable })
    });
    return handleResponse(res);
  },

  async deleteDish(dishId, token) {
    const res = await fetch(`${API_BASE}/dishes/${dishId}`, {
      method: 'DELETE',
      headers: token ? { Authorization: `Bearer ${token}` } : getStaffAuthHeader()
    });
    return handleResponse(res);
  },

  // ==========================================
  // ORDER & KITCHEN MANAGEMENT (STAFF / KITCHEN / ADMIN)
  // ==========================================
  async getStaffOrders(params = {}, token) {
    const query = new URLSearchParams();
    if (params.status) query.append('status', params.status);
    if (params.order_type) query.append('order_type', params.order_type);
    if (params.search) query.append('search', params.search);
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);

    const res = await fetch(`${API_BASE}/orders?${query.toString()}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : getStaffAuthHeader()
    });
    return handleResponse(res);
  },

  async getAdminBookings(params = {}, token) {
    return this.getStaffOrders(params, token);
  },

  async updateOrderStatus(bookingId, status, token) {
    const res = await fetch(`${API_BASE}/orders/${bookingId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : getStaffAuthHeader())
      },
      body: JSON.stringify({ status })
    });
    return handleResponse(res);
  },

  async updateBookingStatus(bookingId, status, token) {
    return this.updateOrderStatus(bookingId, status, token);
  },

  async resendNotification(bookingId, token) {
    const res = await fetch(`${API_BASE}/orders/${bookingId}/resend-notification`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : getStaffAuthHeader()
    });
    return handleResponse(res);
  },

  // ==========================================
  // ADMIN DASHBOARDS & LOGS
  // ==========================================
  async getStats(token) {
    const res = await fetch(`${API_BASE}/admin/stats`, {
      headers: token ? { Authorization: `Bearer ${token}` } : getStaffAuthHeader()
    });
    return handleResponse(res);
  },

  async getAuditLogs(limit = 50, token) {
    const res = await fetch(`${API_BASE}/admin/audit-logs?limit=${limit}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : getStaffAuthHeader()
    });
    return handleResponse(res);
  },

  async getNotificationLogs(limit = 50, token) {
    const res = await fetch(`${API_BASE}/admin/notification-logs?limit=${limit}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : getStaffAuthHeader()
    });
    return handleResponse(res);
  },

  // ==========================================
  // SYSTEM & NETWORK INFO
  // ==========================================
  async getNetworkInfo() {
    try {
      const res = await fetch(`${API_BASE}/network-info`);
      return handleResponse(res);
    } catch {
      return { success: false, mobileBaseUrl: window.location.origin };
    }
  },

  // ==========================================
  // REAL-TIME EVENT STREAM (SSE)
  // ==========================================
  subscribeToEvents(onEvent) {
    if (typeof window === 'undefined' || !window.EventSource) return () => {};

    const eventSource = new EventSource(`${API_BASE}/events`);

    eventSource.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        onEvent(payload);
      } catch (err) {
        // Heartbeat or comment
      }
    };

    eventSource.onerror = () => {
      // Reconnects automatically
    };

    return () => {
      eventSource.close();
    };
  }
};
