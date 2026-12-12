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
};
