# `@nacrejs/cli`

Nacre's command-line tool. The command is `nacre`, and for now it has one subcommand: generate a Nacre project's `ios/`.

```bash
npx nacre generate .
```

**Effect**: the project gets a new (or fully rebuilt) `ios/` folder with the launch shell, the runtime, the capability packages the project installed, the app icon, the launch screen, and an XcodeGen project description, `project.yml`.

The generated `ios/` stays out of version control and can be deleted and regenerated at any time, so don't edit files inside it.

## What it needs installed in the project

This package has **only the command**, nothing that goes into `ios/`. The runtime, the launch shell and the manifest are in [`@nacrejs/ios`](../ios/README.md), and the command looks for them in the project's `node_modules/@nacrejs/ios`:

```bash
npm install @nacrejs/ios @nacrejs/cli @nacrejs/types
```

| Package | What it provides |
| --- | --- |
| `@nacrejs/ios` | The runtime, the launch shell and the manifest |
| `@nacrejs/cli` | The `nacre` command |
| `@nacrejs/types` | Types for writing code |

Capability packages (Keychain, location and so on) are embedded in the project when installed and absent otherwise; there is nothing else to declare.

## Usage

```
nacre generate <project-dir> [--runtime=framework|source] [--runtime-path=<dir>]
```

| Option | Meaning |
| --- | --- |
| `--runtime=framework` | The default. The project uses the prebuilt `Nacre.xcframework` from `@nacrejs/ios` |
| `--runtime=source` | The project pulls in the runtime's Xcode project as a subproject. For people working on the runtime: a changed line of C++ takes effect on the next build |
| `--runtime-path=<dir>` | Where the runtime source is, for `source`. Inside this repository it can be omitted; the default is the repository's `ios/` |

After generating, two more steps: bundle your JS into `ios/JS/main.js`, then run `xcodegen generate` inside `ios/`.

The project's settings (name, bundle ID, languages, usage descriptions, app icon, launch screen) are in `nacre.config.json`. See [Configuring the app](../../docs/guides/project-config.md).

## Errors

The command's output is in English, and errors start with `nacre:`. **When there is an error, the command stops before changing any file.**

| Situation | Error |
| --- | --- |
| `@nacrejs/ios` isn't installed in the project | `@nacrejs/ios is not installed in <project-dir>. …  Run: npm install @nacrejs/ios` |
| The manifest of `@nacrejs/ios` is in a format this command doesn't know | `the installed @nacrejs/ios uses manifest version 2, but this @nacrejs/cli reads manifest version 1. Update @nacrejs/cli and @nacrejs/ios so that they match` |
| The package has no prebuilt runtime | `@nacrejs/ios: Nacre.xcframework is missing from <dir>. The package is incomplete; reinstall it` |
| A dependency is listed but not installed | `dependency <package> is not installed. Run npm install in the project first` |
| A mistake in the configuration | See the table in [Configuring the app](../../docs/guides/project-config.md#写错时的报错) |

## Manifest format version

The manifest of `@nacrejs/ios`, `nacre-ios.json`, is the contract between that package and this command, and it has a `manifestVersion` entry. This command currently understands `1`. If the manifest format changes later, an older command stops and says plainly that it can't read it, instead of generating a broken project.

## Tests

```bash
cd packages/cli && npm test
```

The cases are under `test/`: `split.test.js` (how it finds `@nacrejs/ios`, the manifest format version, usage and the output language), `generate.test.js` (project settings and capability packages), `icon.test.js` (the app icon) and `launch.test.js` (the launch screen). Each one builds a minimal project in a temporary directory, runs the command once, and checks the generated files and the errors. Run them whenever the command changes.

## Not possible yet

| What you want to do | Where it stands |
| --- | --- |
| Create a new project | There is no command for it; create one by hand following [Building your own app](../../docs/guides/your-own-app.md) |
| Bundle the JS, generate the project, build and install to the simulator with one command | Not available. Run the steps after generating yourself |
| Generate an Android project | Not available; Nacre only supports iOS for now |
