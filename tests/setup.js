// Loaded by a <script> tag in the extension pages
global.isLoggedIn = require('../src/session').isLoggedIn;
global.originPattern = require('../src/session').originPattern;

// Mock browser WebExtension API
global.browser = {
  storage: {
    local: {
      get: jest.fn(() => Promise.resolve({})),
      set: jest.fn(() => Promise.resolve()),
    },
    onChanged: {
      addListener: jest.fn(),
    },
  },
  tabs: {
    query: jest.fn(() => Promise.resolve([{ id: 1 }])),
    create: jest.fn(() => Promise.resolve()),
    onActivated: {
      addListener: jest.fn(),
    },
    onUpdated: {
      addListener: jest.fn(),
    },
  },
  windows: {
    create: jest.fn(() => Promise.resolve()),
  },
  permissions: {
    request: jest.fn(() => Promise.resolve(true)),
    contains: jest.fn(() => Promise.resolve(true)),
    remove: jest.fn(() => Promise.resolve(true)),
  },
  browserAction: {
    setPopup: jest.fn(),
    onClicked: {
      addListener: jest.fn(),
    },
  },
  pageAction: {
    show: jest.fn(),
    hide: jest.fn(),
    onClicked: {
      addListener: jest.fn(),
    },
  },
  runtime: {
    openOptionsPage: jest.fn(),
    sendMessage: jest.fn(() => Promise.resolve()),
    onMessage: {
      addListener: jest.fn(),
    },
  },
};
