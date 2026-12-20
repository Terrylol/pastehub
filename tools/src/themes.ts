import type { GlobalThemeOverrides } from 'naive-ui';

const brand = {
  primaryColor: '#225fe1',
  primaryColorHover: '#3b76f0',
  primaryColorPressed: '#174dbb',
  primaryColorSuppl: '#3b76f0',
};

export const lightThemeOverrides: GlobalThemeOverrides = {
  common: brand,

  Menu: {
    itemHeight: '32px',
  },

  Layout: { color: '#f8fafc' },

  AutoComplete: {
    peers: {
      InternalSelectMenu: { height: '500px' },
    },
  },
};

export const darkThemeOverrides: GlobalThemeOverrides = {
  common: brand,

  Notification: {
    color: '#333333',
  },

  AutoComplete: {
    peers: {
      InternalSelectMenu: { height: '500px', color: '#1e1e1e' },
    },
  },

  Menu: {
    itemHeight: '32px',
  },

  Layout: {
    color: '#1c1c1c',
    siderColor: '#232323',
    siderBorderColor: 'transparent',
  },

  Card: {
    color: '#232323',
    borderColor: '#282828',
  },

  Table: {
    tdColor: '#232323',
    thColor: '#353535',
  },
};
