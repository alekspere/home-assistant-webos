# Home Assistant TV

An unofficial community launcher for opening your existing Home Assistant dashboard directly from the LG webOS launcher. The app uses the modern native [Chromium Browser](https://github.com/sarahahzub/WebOS-Chromium) available through Homebrew Channel.

## Install

1. Install Chromium Browser (version 1.1.38 or newer recommended) from Homebrew Channel.
2. Install the latest Home Assistant TV IPK from [Releases](https://github.com/alekspere/home-assistant-webos/releases/latest), or add `https://github.com/alekspere/home-assistant-webos` to your Glasshouse app catalogs.
3. Open Home Assistant TV and enter your Home Assistant server or dashboard URL.
4. Sign in directly to Home Assistant. Select **Keep me logged in** if you want to retain the session.

The address is saved on the TV. Subsequent launches go straight to Chromium in fullscreen without a countdown. No Home Assistant frontend scripts or server configuration are required.

## Chromium settings

- To avoid saving website passwords, select **Never** on the password-save prompt for your Home Assistant site, or turn off **Offer to save passwords** in Chromium's password manager settings. Home Assistant's persistent login is independent of password saving.
- Chromium for webOS has its renderer sandbox disabled. Its startup banner can be permanently dismissed using the browser's **Don't show again** option when offered. See the [browser's documented limitations](https://github.com/sarahahzub/WebOS-Chromium#known-limitations).

The app uses the supported URL and fullscreen launch parameters. The installed browser owns its profile and security preferences.

## Change the address

In case Chromium returns to the launcher or fails to start, choose **Change URL**. You can also explicitly open the configuration form with the webOS CLI:

```sh
ares-launch -d YOUR_TV -p '{"settings":true}' io.github.alekspere.hawebos
```

For initial setup only, the `url` launch parameter accepts a server address. The app does not override an existing saved URL with a launch parameter.

## Build

Requires Node.js and the LG webOS CLI. From the repository directory:

```sh
npm exec --yes --package=@webos-tools/cli@3.2.6 -- ares-package --no-minify --outdir dist app
```

The resulting `dist/io.github.alekspere.hawebos_<version>_all.ipk` can be installed from Glasshouse or with `ares-install`.

Version tags trigger a GitHub release and refresh the Glasshouse catalog.

## Compatibility

The native Chromium port supports webOS 4.4 and newer. This launcher has been developed using an LG CX running webOS 5.6.2. Browser startup and performance depend on the TV's available memory and the dashboard's complexity.

This is an independent, unofficial launcher. Home Assistant and Chromium Browser are separate projects.

## Branding

The app's icon uses the official [Home Assistant logomark](https://github.com/home-assistant/assets/tree/master/logo), resized for webOS. The Home Assistant name and logo are trademarks of the Open Home Foundation. The logo is subject to the [Home Assistant branding guidelines](https://contributors.home-assistant.io/brand/name-and-logo/); the project's MIT license applies to its own code.
