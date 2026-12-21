const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../app/launcher.js'), 'utf8');

function setup({ saved = '', parameters = {}, browserAvailable = true } = {}) {
  const elements = new Map();
  const documentEvents = {};
  const launches = [];
  let stored = saved;

  function element(id) {
    if (!elements.has(id)) {
      elements.set(id, {
        hidden: true,
        value: '',
        textContent: '',
        events: {},
        focus() {},
        addEventListener(name, callback) { this.events[name] = callback; }
      });
    }
    return elements.get(id);
  }

  function Bridge() {
    this.cancel = () => {};
    this.call = (uri, payload) => {
      launches.push({ uri, payload: JSON.parse(payload) });
      this.onservicecallback(JSON.stringify({ returnValue: browserAvailable }));
    };
  }

  vm.runInNewContext(source, {
    window: { PalmServiceBridge: Bridge, PalmSystem: { launchParams: JSON.stringify(parameters) } },
    document: {
      getElementById: element,
      addEventListener(name, callback) { documentEvents[name] = callback; }
    },
    localStorage: {
      getItem() { return stored; },
      setItem(key, value) { stored = value; }
    },
    URL,
    setTimeout() { return 1; },
    clearTimeout() {}
  });

  return { element, documentEvents, launches, stored: () => stored };
}

test('first launch asks for a URL and opens Chromium after submission', () => {
  const app = setup();
  assert.equal(app.element('configuration').hidden, false);
  assert.equal(app.launches.length, 0);
  app.element('address').value = 'https://ha.example/dashboard';
  app.element('configuration').events.submit({ preventDefault() {} });
  assert.equal(app.stored(), 'https://ha.example/dashboard');
  assert.equal(app.element('configuration').hidden, true);
  assert.deepEqual(app.launches, [{
    uri: 'luna://com.webos.applicationManager/launch',
    payload: {
      id: 'io.github.sarahahzub.chromium',
      params: { target: 'https://ha.example/dashboard', fullscreen: true }
    }
  }]);
});

test('saved URL launches immediately and relaunch reopens it', () => {
  const app = setup({ saved: 'https://ha.example/' });
  assert.equal(app.launches.length, 1);
  assert.equal(app.element('configuration').hidden, true);
  assert.equal(app.element('actions').hidden, true);
  app.documentEvents.webOSRelaunch({ detail: {} });
  assert.equal(app.launches.length, 2);
});

test('explicit settings launch permits configuration without changing the saved URL', () => {
  const app = setup({ saved: 'https://ha.example/', parameters: { settings: true } });
  assert.equal(app.launches.length, 0);
  assert.equal(app.element('configuration').hidden, false);
  assert.equal(app.element('address').value, 'https://ha.example/');
});

test('provisioning URL is accepted only before the address has been saved', () => {
  const first = setup({ parameters: { url: 'https://ha.example' } });
  assert.equal(first.stored(), 'https://ha.example/');
  assert.equal(first.launches.length, 1);
  const existing = setup({ saved: 'https://ha.example/', parameters: { url: 'https://other.example/' } });
  assert.equal(existing.launches[0].payload.params.target, 'https://ha.example/');
});

test('invalid addresses and unavailable browser are recoverable', () => {
  const app = setup();
  app.element('address').value = 'https://user:password@ha.example/';
  app.element('configuration').events.submit({ preventDefault() {} });
  assert.equal(app.launches.length, 0);
  assert.equal(app.stored(), '');
  const failed = setup({ saved: 'https://ha.example/', browserAvailable: false });
  assert.equal(failed.element('actions').hidden, false);
  assert.match(failed.element('status').textContent, /could not be opened/);
});
