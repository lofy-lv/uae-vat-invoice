export const authKeys = { me: ['auth', 'me'] };

export const businessKeys = { profile: ['business'] };

export const customerKeys = {
  all: ['customers'],
  list: (params) => ['customers', 'list', params],
  detail: (id) => ['customers', 'detail', id],
};

export const invoiceKeys = {
  all: ['invoices'],
  list: (params) => ['invoices', 'list', params],
  detail: (id) => ['invoices', 'detail', id],
  // Under "invoices" so that every invoice change also refreshes the dashboard.
  summary: (month) => ['invoices', 'summary', month],
};
