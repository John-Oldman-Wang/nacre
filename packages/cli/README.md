# `@nacrejs/cli`

The command-line tool for [Nacre](https://john-oldman-wang.github.io/nacre/), a JavaScript runtime for iOS and Android apps. The command is `nacre`, and it has one subcommand: generate a Nacre project's `ios/` or `android/` folder.

[Documentation](https://john-oldman-wang.github.io/nacre/) · [中文文档](https://john-oldman-wang.github.io/nacre/zh/)

## Install

The command takes everything it puts into `ios/` from [`@nacrejs/ios`](https://www.npmjs.com/package/@nacrejs/ios), and everything it puts into `android/` from [`@nacrejs/android`](https://www.npmjs.com/package/@nacrejs/android), so the project installs the command and its platform's package. For iOS:

```bash
npm install -D @nacrejs/ios @nacrejs/cli @nacrejs/types
```

For Android:

```bash
npm install -D @nacrejs/android @nacrejs/cli @nacrejs/types
```

## Usage

```bash
npx nacre generate .
```

**Effect**: the project gets a new (or fully rebuilt) `ios/` folder with the launch shell, the runtime, the capability packages the project installed, the app icon, the launch screen, and an XcodeGen project description, `project.yml`.

`ios/` is generated: keep it out of version control and don't edit files inside it. Delete and regenerate it at any time.

After generating, two more steps: bundle your JS into `ios/JS/main.js`, then run `xcodegen generate` inside `ios/`. [Building your own app](https://john-oldman-wang.github.io/nacre/ios/guides/your-own-app) puts the three steps into one `npm run ios` script.

In an Android project the command generates `android/`, a Gradle project with the launch shell and resources. After generating, bundle your JS into `android/app/src/main/assets/main.js`, then run `./gradlew assembleDebug` inside `android/`. See [Building an Android app](https://john-oldman-wang.github.io/nacre/android/guides/your-own-app).

```
nacre generate <project-dir> [--runtime=framework|source] [--runtime-path=<dir>]
```

| Option | Meaning |
| --- | --- |
| `--runtime=framework` | The default. The project uses the compiled runtime from the platform package: `Nacre.xcframework` from `@nacrejs/ios`, or the runtime in `maven/` from `@nacrejs/android` |
| `--runtime=source` | The project builds the runtime from its source tree. Only for working on Nacre itself |
| `--runtime-path=<dir>` | Where the runtime's source tree is, for `--runtime=source` |

The project's settings (platform, name, bundle ID, languages, orientations, usage descriptions, app icon, launch screen) are in `nacre.config.json`. Its `platform`, `"ios"` or `"android"`, is required: it tells the command which folder to generate. See Configuring the app for [iOS](https://john-oldman-wang.github.io/nacre/ios/guides/project-config) and for [Android](https://john-oldman-wang.github.io/nacre/android/guides/project-config).

## Capability packages

On iOS, capability packages such as `@nacrejs/core-location` are added to the generated project when they are in the project's own `dependencies` or `devDependencies`. There is nothing else to declare. See [Core and capability packages](https://john-oldman-wang.github.io/nacre/ios/api/capabilities).

## Errors

Errors start with `nacre:`. **When there is an error, the command stops before changing any file.**

| Situation | Error |
| --- | --- |
| The platform's package (`@nacrejs/ios` or `@nacrejs/android`) isn't installed in the project | `@nacrejs/ios is not installed in <project-dir>. … Run: npm install @nacrejs/ios` (`@nacrejs/android` likewise) |
| The platform's package and `@nacrejs/cli` are versions that don't match | `the installed @nacrejs/ios uses manifest version …, but this @nacrejs/cli reads manifest version 1. Update @nacrejs/cli and @nacrejs/ios so that they match` (`@nacrejs/android` likewise) |
| A package is missing its compiled framework | `<package>: <file> is missing from <dir>. The package is incomplete; reinstall it` |
| A dependency is listed in `package.json` but not installed | `dependency <package> is not installed. Run npm install in the project first` |
| A mistake in `nacre.config.json` | See [Errors for invalid configuration](https://john-oldman-wang.github.io/nacre/ios/guides/project-config#errors-for-invalid-configuration) |

## License

FSL-1.1-MIT, see `LICENSE.md`.
