/* Native Chromium is a separate webOS app. The launcher's only stored data is the URL. */
(function () {
  'use strict';

  var addressKey = 'dashboard-url';
  var browserId = 'io.github.sarahahzub.chromium';
  var form = document.getElementById('configuration');
  var address = document.getElementById('address');
  var status = document.getElementById('status');
  var actions = document.getElementById('actions');
  var savedAddress = '';
  var activeRequest = null;
  var handedOff = false;

  function parseAddress(input) {
    if (typeof input !== 'string') return '';
    try {
      var url = new URL(input.trim());
      if ((url.protocol === 'https:' || url.protocol === 'http:') &&
          url.hostname && !url.username && !url.password) {
        return url.href;
      }
    } catch (error) {}
    return '';
  }

  function store(input) {
    try {
      localStorage.setItem(addressKey, input);
      savedAddress = input;
      return true;
    } catch (error) {
      status.textContent = 'The TV could not save the address. Try again.';
      return false;
    }
  }

  function configure() {
    handedOff = false;
    form.hidden = false;
    actions.hidden = true;
    address.value = savedAddress;
    status.textContent = '';
    address.focus();
  }

  function failed() {
    status.textContent = 'Chromium Browser could not be opened. Install or update Chromium Browser from Homebrew Channel.';
    actions.hidden = false;
    document.getElementById('retry').focus();
  }

  function launch() {
    if (!savedAddress || activeRequest) return;
    form.hidden = true;
    actions.hidden = true;
    handedOff = false;
    status.textContent = 'Opening Home Assistant…';

    var Bridge = window.PalmServiceBridge || window.WebOSServiceBridge || window.webOSServiceBridge;
    if (!Bridge) {
      failed();
      return;
    }
    var request;
    var timeout;
    function complete(success) {
      if (activeRequest !== request) return;
      activeRequest = null;
      clearTimeout(timeout);
      try { request.cancel(); } catch (error) {}
      if (success) {
        handedOff = true;
      } else {
        failed();
      }
    }
    try {
      request = new Bridge();
      activeRequest = request;
      request.onservicecallback = function (message) {
        var result;
        try { result = JSON.parse(message); } catch (error) {}
        complete(Boolean(result && result.returnValue));
      };
      timeout = setTimeout(function () { complete(false); }, 10000);
      request.call('luna://com.webos.applicationManager/launch', JSON.stringify({
        id: browserId,
        params: { target: savedAddress, fullscreen: true }
      }));
    } catch (error) {
      if (activeRequest === request) complete(false);
      else failed();
    }
  }

  function start(parameters) {
    if (activeRequest) return;
    parameters = parameters || {};
    if (parameters.settings === true) {
      configure();
      return;
    }
    if (!savedAddress) {
      var suppliedAddress = parseAddress(parameters.url);
      if (suppliedAddress && store(suppliedAddress)) {
        launch();
        return;
      }
      configure();
      return;
    }
    launch();
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var valid = parseAddress(address.value);
    if (!valid) {
      status.textContent = 'Enter an HTTP or HTTPS address without embedded credentials.';
      address.focus();
    } else if (store(valid)) {
      launch();
    }
  });
  document.getElementById('retry').addEventListener('click', launch);
  document.getElementById('configure').addEventListener('click', configure);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && handedOff) {
      status.textContent = 'Chromium has returned to the launcher.';
      actions.hidden = false;
    }
  });

  try { savedAddress = parseAddress(localStorage.getItem(addressKey)); } catch (error) {}
  var initialParameters = {};
  try {
    var system = window.webOSSystem || window.PalmSystem;
    if (system && system.launchParams) initialParameters = JSON.parse(system.launchParams);
  } catch (error) {}

  document.addEventListener('webOSRelaunch', function (event) { start(event.detail); });
  start(initialParameters);
}());
