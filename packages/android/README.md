# `@nacrejs/android`

> Node.js for servers, browsers for the web, Nacre for apps.

This package is what goes into a Nacre project's `android/` folder: the app shell template and a manifest. It has no commands. The `nacre` command from `@nacrejs/cli` reads it from `node_modules/@nacrejs/android` when `nacre.config.json` says `"platform": "android"`, and generates `android/`.

It is not published yet. For now it only works inside the Nacre repository, with `nacre generate <project> --runtime=source`, which builds the runtime from the repository's `android/` folder. The compiled runtime (`--runtime=framework`) comes next.

## License

[FSL-1.1-MIT](LICENSE.md)
