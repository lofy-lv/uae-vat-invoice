export const authKeys = { me: ['auth', 'me'] };

export const businessKeys = { profile: ['business'] };

export const customerKeys = {
  all: ['customers'],
  list: (params) => ['customers', 'list', params],
};
