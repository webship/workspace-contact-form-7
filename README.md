# @webship.co/workspace-contact-form-7

<!-- links:start -->
**Links:** [npm](https://www.npmjs.com/package/@webship.co/workspace-contact-form-7) · [GitHub](https://github.com/webship/workspace-contact-form-7) · [Issues](https://github.com/webship/workspace-contact-form-7/issues) · [Releases](https://github.com/webship/workspace-contact-form-7/releases) · [Docs](https://webship.co/docs/webship-workspace/1.0.x/plugins/contact-form-7) · [Webship Workspace](https://webship.co/docs/webship-workspace/1.0.x)
<!-- links:end -->

Contact Form 7 for the [Webship Workspace](https://github.com/webship/workspace) dashboard, on top of its
WordPress plugin ([`@webship.co/workspace-wordpress`](https://github.com/webship/workspace-wordpress)):
a builder that makes a real WordPress site with its forms in a container — the free Contact Form 7 plugin from the
plugin directory — the default accounts (one per role the forms know), the sample forms with their pages and mails,
the forms' own tool, the
[Contact Form 7 step pack](https://github.com/webship/contact-form-7-steps) wired into the workspace's testing setup
next to the WordPress one it extends, and its AI items — two agents, a skill, a command and two prompts — each
listed in the workspace folder of its kind.

The workspace is container-based (DDEV by default): a site with forms is a WordPress project like any other, so the
row menus the core draws (start, stop, launch, backup, clone, remove, tests) work on it unchanged. The plugin claims
its sites with a file of its own (`.ddev/config.contact-form-7.yaml`), so the Tests menu of the row offers the test
users of the forms.

It is made from the reference platform plugin, `@webship.co/workspace-wordpress`, and builds on it: the site is
made by that plugin's builder, and WP-CLI is that plugin's tool (`cmd-tools-wordpress-cli.sh`).

## Install

```bash
cd ~/workspace
bash core/scripts/plugins.sh --require @webship.co/workspace-contact-form-7 --with-needs   # npm install into the dashboard, with the WordPress plugin
bash core/scripts/plugins.sh --activate contact-form-7 --with-needs                         # plugins.contact-form-7 in settings.yml, and what it needs
bash core/scripts/plugins.sh --install contact-form-7                                       # the builder, the tool, functions, args, AI items
bash core/scripts/plugins.sh --configure contact-form-7                                     # nothing to configure: it has no settings file
```

Or the same steps with the core's command line, from the workspace: `webship-workspace plugin require contact-form-7 --with-needs`, then `plugin activate`, `plugin install` (and `plugin configure`) with the same name.

The same four steps are buttons on the dashboard's **Settings → Plugins** page. `--install` is
idempotent. `--uninstall` removes what it placed; an AI item you edited stays. The WordPress plugin
cannot be deactivated or uninstalled while this one is in use: take this one off first.

Everything the plugin carries lands in the folder it belongs to, when that folder is an active
workspace folder:

| What | Lands in |
| --- | --- |
| `cmd-contact-form-7-project.sh`, `cmd-tools-contact-form-7-forms.sh` | every active sites folder: `dev/`, `test/`, `sandboxes/`, `demos/` |
| The first feature of the forms, and the script that writes the sample forms, a tidy-up, a status and the counts | `core/scripts/plugins/contact-form-7/`, beside its functions |
| The agents `contact-form-7-site-builder`, `contact-form-7-tester` | `ai-agents/` |
| The skill `contact-form-7-scenarios` | `ai-skills/` |
| The command `/contact-form-7-test` | `ai-commands/` |
| The prompts `contact-form-7-build-and-test`, `contact-form-7-mail-round` | `ai-prompts/` |

There they are listed like any other item of the folder, and installed into Claude Code from there.

## What it needs

A workspace starts empty, so the manifest says what else this plugin needs (`needs`):

- one sites folder, for the builder: `dev`, `test`, `sandboxes`, `demos` (`dev` is the one added when none is there). The folder also carries `cmd-tools-testing.sh` and the Users tools this plugin's hooks answer to.
- `wordpress`, the WordPress plugin: the site is made by its builder (`wordpress_build`), its testing hook runs first on a site with forms (the WordPress step pack, its users registry), and WP-CLI goes through its tool. `--with-needs` requires it from npm (`@webship.co/workspace-wordpress`), or from the folder beside this package when it was required from a path.
- `ai-agents`, `ai-skills`, `ai-commands` and `ai-prompts`: the AI folders its agents, its skill, its command and its prompts are placed in.

`--require` says so, `--activate` and `--install` stop until the workspace has them, and `--with-needs` adds what is missing first:

```bash
bash core/scripts/plugins.sh --activate contact-form-7 --with-needs   # dev, wordpress and the four AI folders are required, activated and installed first
bash core/scripts/plugins.sh --install contact-form-7
```

Everything the builder runs for a site runs in the site's own container, through the container tool the workspace already needs: WP-CLI is in the web container. The plugin asks for no command of its own on the machine.

## What the package holds

| Path | What it is |
| --- | --- |
| `commands/cmd-contact-form-7-project.sh` | The builder, in the Build list as **Contact Form 7 (forms on WordPress)**, installed into every sites folder |
| `commands/cmd-tools-contact-form-7-forms.sh` | The forms' tool: what the forms hold, the default accounts, the sample forms, a tidy-up |
| `scripts/functions/fun-contact-form-7.sh` | The bash functions behind them, sourced by bootstrap once installed; the names the core's tools look for (`set_contact_form_7_users`, `add_contact_form_7_users`, `cancel_contact_form_7_users`, `testing_configure_contact_form_7`, the plugin's name with underscores for its dashes), and the same names with dashes for a core that looks for those ([webship/workspace#1154](https://github.com/webship/workspace/issues/1154)) |
| `scripts/args/arg-contact-form-7.sh`, `arg-contact-form-7-forms.sh` | Their argparse; the Build form draws the builder's flags from the first |
| `scripts/form-site.php` | The script the functions run in the site with WP-CLI: the sample forms and their pages, a tidy-up, a status and the counts, each through the plugin's own functions (the step pack's own script) |
| `testing/forms.feature` | The first feature a site with forms gets when testing is set up |
| `ai/agents/contact-form-7-site-builder.md` | The agent that builds and maintains sites with forms with these commands |
| `ai/agents/contact-form-7-tester.md` | The agent that writes and runs scenarios with the forms' step pack |
| `ai/skills/contact-form-7-scenarios/` | The skill: the step pack's phrases by area, the traps found on a real site, three example features |
| `ai/commands/contact-form-7-test.md` | The slash command `/contact-form-7-test <site>`: set up, match every step, run, report |
| `ai/prompts/contact-form-7-build-and-test.md`, `contact-form-7-mail-round.md` | Two prompts: whole launch commands for a new session |
| `src/index.ts` | `register(api)`: what the assistant is told about Contact Form 7 here |
| `features/contact-form-7.feature` | Scenarios for the dashboard's own browser suite |

The `workspacePlugin` block in `package.json` is the manifest the installer reads.

## The builder

Run it from a sites folder. `--help` is safe.

```bash
cd ~/workspace/dev
bash cmd-contact-form-7-project.sh myforms --install --add-users --sample-forms
```

| Flag | What it does |
| --- | --- |
| `--install` | Install WordPress with the workspace account as the administrator, set pretty addresses, then add Contact Form 7 from the plugin directory and activate it: its activation makes its first form, "Contact form 1". Without it, WordPress is downloaded and Contact Form 7 put in its plugins, to activate once the site is installed |
| `--add-users` | With `--install`: add the default accounts, one per role the forms know, each with its role on the site and the name the site shows |
| `--sample-forms` | With `--install`: "Contact form 1" on the page "Contact" (`/contact/`), and "Webship event registration" on the page "Event registration" (`/event-registration/`): a field of each kind (text, email, phone, address, number, date, a menu, radio buttons, boxes, a message, a file of at most 1 MB), a quiz, a box of agreement, its mail to `administrator@example.com` with the file, and a second mail to the visitor. Both forms mail `administrator@example.com`, whatever address the installer has |
| `--version <x>` | The Contact Form 7 release (`latest` by default) |
| `--wordpress-version <x>` | The WordPress release (`latest` by default) |
| `--locale <x>` | The language WordPress is downloaded in |
| `--php-version <x>` | The PHP of the project container (Contact Form 7 asks for 8.3 or later) |
| `--runtime <name>` | The container runtime to build on: `ddev` (the default), `docker`, `kubernetes`, `podman`, `lando` or `docksal`. See [Runtimes](#runtimes) |
| `--launch` | Open the event registration form (or the site) when it is ready |

On DDEV the forms answer at `https://myforms.ddev.site/event-registration/` and `/contact/`, the administration at
`/wp-admin` (the menu "Contact"), the mail catcher at `https://myforms.ddev.site:8026`. The
WordPress plugin's builder makes the project (of the type `wordpress`) and installs the site; the container tool writes
the database settings, the builder writes none. A project of the same name is deleted first.

Nothing paid and no account anywhere: the free plugin from the plugin directory, no integration with an outside
service, the theme WordPress installs with, and forms written by the plugin's own functions.

### Runtimes

```bash
bash cmd-contact-form-7-project.sh myforms --install --add-users --sample-forms                        # DDEV, the default
bash cmd-contact-form-7-project.sh myforms --install --add-users --sample-forms --runtime docker       # Docker Compose
bash cmd-contact-form-7-project.sh myforms --install --add-users --sample-forms --runtime kubernetes   # a Kubernetes cluster
bash cmd-contact-form-7-project.sh myforms --install --add-users --sample-forms --runtime lando        # Lando
bash cmd-contact-form-7-project.sh myforms --install --add-users --sample-forms --runtime docksal      # Docksal
```

Without `--runtime` a build takes `container.runtime` of the workspace's `settings.yml`, then DDEV.
It needs a Webship Workspace with the container runtimes
([webship/workspace#694](https://github.com/webship/workspace/issues/694)); on an older one the
builder refuses `--runtime` and builds on DDEV only. Lando and Docksal need a Workspace whose runtime
layer has them ([webship/workspace#729](https://github.com/webship/workspace/issues/729),
[#730](https://github.com/webship/workspace/issues/730)).

| | DDEV | Docker Compose | Kubernetes | Podman | Lando | Docksal |
| --- | --- | --- | --- | --- | --- | --- |
| Build with `--install --add-users --sample-forms` | Yes | Not yet run | Not yet run | Not yet run | Not yet run | Not yet run |
| The forms, their answers and the administration; a login as the default accounts | Yes | Not yet run | Not yet run | Not yet run | Not yet run | Not yet run |
| `cmd-tools-contact-form-7-forms.sh` (what the forms hold), and WP-CLI (`cmd-tools-wordpress-cli.sh`) | Yes | Not yet run | Not yet run | Not yet run | Not yet run | Not yet run |
| Test users, cancelled and added | Yes | Not yet run | Not yet run | Not yet run | Not yet run | Not yet run |
| The mail of a sent form caught by Mailpit | Yes | Not yet run | Not yet run | Not yet run | Not yet run | Not yet run |
| The testing setup, the first feature and the step pack's features | Yes | Not yet run | Not yet run | Not yet run | Not yet run | Not yet run |
| The row in the dashboard, and remove | Yes | Not yet run | Not yet run | Not yet run | Not yet run | Not yet run |

"Yes" means it was run on a real site of that runtime. A runtime "Not yet run" runs the same code (the WordPress
plugin's builder on that runtime, then the same WP-CLI calls) and was not run yet. The step pack's mail steps read
Mailpit at port 8026 of the site by default; on another runtime set `worldParameters.mailUrl` in `cucumber.js` to the
address of the runtime's mail catcher.

| Runtime | The site's address | What the project carries |
| --- | --- | --- |
| DDEV | `https://myforms.ddev.site` | `.ddev/config.yaml`, and the plugin's claim `.ddev/config.contact-form-7.yaml` |
| Docker Compose | `http://127.0.0.1:<port>`, printed by the build | `compose.yaml`, `.webship/runtime/Dockerfile` |
| Kubernetes | `http://<node address>:<port>`, printed by the build | The same, and `k8s/` (the namespace `ws-myforms`) |
| Lando | `http://127.0.0.1:<port>`, printed by the build | `.lando.yml` (Lando's proxy stays off) |
| Docksal | `http://myforms.docksal.site`, on Docksal's own proxy | `.docksal/docksal.env`, `.docksal/docksal.yml` |

What differs on Docker Compose, Kubernetes, Lando and Docksal:

- **The claim** is `platform: contact-form-7` in the `x-webship` block (the core's `rt_claim`): no `.ddev/` folder is written there, and the row's Tests menu offers the list of the forms by it.
- **The site** is the WordPress plugin's, built on the same runtime: its `wp-config.php` with the stack's database (`db`/`db`/`db` on the host `db`), the address it is asked on, and the `.htaccess` Apache needs.
- **Cancelling the test users** deletes them, as on DDEV; the sample forms stay, and `--add-users` puts the accounts back.
- **HTTPS and a host name** are DDEV's: a runtime's address is plain HTTP.

The same commands work on every runtime: `cmd-tools-contact-form-7-forms.sh`, `cmd-tools-add-users.sh`,
`cmd-tools-testing.sh`. The pattern is the Workspace's
[`core/docs/plugins-on-runtimes.md`](https://github.com/webship/workspace/blob/1.0.x/core/docs/plugins-on-runtimes.md).

### The plugin's claim on the project

A site with forms is a project of the type `wordpress`, which is the WordPress plugin's. On DDEV the builder leaves
`.ddev/config.contact-form-7.yaml` in the project: a config overlay of the container tool with one key
(`web_environment: WEBSHIP_WORKSPACE_PLATFORM=contact-form-7`, in the web container's environment from its next
start; nothing of the site reads it). The file's name is what the workspace reads: a project that carries
`config.<plugin>.yaml` takes the test users of that plugin, so the row's Tests menu offers the list of the forms
(`contact-form-7`) instead of the WordPress one. On another runtime the claim is `platform: contact-form-7` in the
`x-webship` block (see [Runtimes](#runtimes)). A WordPress project that got the plugin another way (its folder in the
plugins) is a site with forms for the tools too.

### The forms' tool

The tool runs the plugin's `form-site.php` with WP-CLI in the site's container for the sample forms, the tidy-up, the
status and the counts, which writes the forms with the plugin's own functions, so their fields, mails and messages
are the ones the plugin keeps.

```bash
bash cmd-tools-contact-form-7-forms.sh myforms                   # the forms and their shortcodes
bash cmd-tools-contact-form-7-forms.sh myforms --add-users       # the default accounts, with their roles and names
bash cmd-tools-contact-form-7-forms.sh myforms --cancel-users    # delete them; the forms stay
bash cmd-tools-contact-form-7-forms.sh myforms --sample-forms    # the sample forms and their pages, as the build makes them
bash cmd-tools-contact-form-7-forms.sh myforms --tidy            # take away what a stopped test run left
```

The tidy-up deletes the forms named "Webship test …" (exactly that case: a run names what it makes so), and gives the
two sample forms their fields, mails and messages back.

WP-CLI is the WordPress plugin's tool:

```bash
bash cmd-tools-wordpress-cli.sh myforms --run "post list --post_type=wpcf7_contact_form"
bash cmd-tools-wordpress-cli.sh myforms --run "plugin get contact-form-7 --field=version"
```

### The default accounts

| Account | Address | Role on the site | What it may do with the forms | Handle in the tests |
| --- | --- | --- | --- | --- |
| `administrator` | `administrator@example.com` | administrator | Every form, and the integrations; the sample forms mail it | `admin` |
| `editor` | `editor@example.com` | editor | Adds, edits, copies and deletes forms | `editor` |
| `author` | `author@example.com` | author | Reads the list of forms and a form's editor, changes nothing | `author` |

One account per role the forms know (the plugin gives its rights by role), each named after it ("Editor Test" on the
site), with the password of the workspace's other default lists. They are for local sites and for tests; a test suite
logs in as them and never creates or deletes one. An account of your own, and the workspace account, stay when the
default accounts are added or cancelled.

The row's Tests menu offers **Add the test users** and **Cancel the test users** for a site this plugin claims: they
run the same list as

```bash
bash cmd-tools-add-users.sh myforms contact-form-7       # the core's tool, with the plugin's list
bash cmd-tools-cancel-users.sh myforms contact-form-7
```

Adding them again gives each its role and its name back. Cancelling deletes the accounts; the sample forms and their
pages are not theirs and stay. The plugin's name has dashes: the core's tools look for its functions with
underscores (`cancel_contact_form_7_users`); a core that still looks for the dashed name of the cancel
([webship/workspace#1154](https://github.com/webship/workspace/issues/1154)) finds `cancel_contact-form-7_users`, which
the plugin defines too.

### Test a site with forms

```bash
bash cmd-tools-testing.sh myforms                 # webship-js, both step packs, the users registry, the first features
bash cmd-tools-testing.sh myforms --run           # run the suite in the container
bash cmd-tools-testing.sh myforms --run --path tests/features/forms.feature
bash cmd-tools-testing.sh myforms --list-steps    # the step packs the project has, in one profile
```

`cmd-tools-testing.sh` is the workspace's own. For a site with forms, this plugin's hook first runs the WordPress
plugin's (its pack, its users registry, `tests/features/site.feature`), then adds `@webship-js/contact-form-7-steps` to
`package.json` and its step definitions to `cucumber.js` in the same profile (the forms' pack is an extension of the
WordPress one and loads it itself), adds the tags that keep the pack's assertions that must fail out of a normal run,
the handles of the forms' accounts (with the addresses the mail steps read and the names the site shows; overridable
with `WP_<HANDLE>_USER` and `WP_<HANDLE>_PASSWORD`) in the users registry, and `tests/features/forms.feature` (a visitor
refused and told why, the contact form sent and its mail, the editor and the author in the forms' administration); it
makes sure the default accounts are on the site. The mail catcher's address is the pack's default, port 8026 of the
site. It is idempotent: a second run adds what is missing and keeps what was changed.

## The AI items

`ai/` in the package holds one folder per kind, the manifest's `ai` block names each item, and
`--install` places it in the workspace folder of that kind.

| Kind | Item | Use it to |
| --- | --- | --- |
| Agent | `contact-form-7-site-builder` | Build, update, maintain or remove a site with forms with the builder, the forms' tool and the WP-CLI tool, in containers only, with nothing paid and no account anywhere |
| Agent | `contact-form-7-tester` | Set the testing stack up, look at the forms in the Playwright MCP browser first, write scenarios from the packs' steps and run them; it never creates an account in a suite and never writes a platform name into a step phrase |
| Skill | `contact-form-7-scenarios` | Write a scenario from phrases that exist: the packs' steps by area, the handles of the users registry, the traps found on a real site, and three features that pass on a fresh site with the sample forms |
| Command | `/contact-form-7-test <site> [feature or @tag]` | Run the suite of a site from inside a session: set up when missing, match every step, run, report what failed and why |
| Prompt | `contact-form-7-build-and-test` | Start a session that builds a site with forms, says what it holds, sets the testing stack up and runs the first feature |
| Prompt | `contact-form-7-mail-round` | Start a session that writes and runs the scenario of a form and its mail: refused, sent, and the mail read |

After `--install` each is in its folder on the dashboard. **Install** there puts an agent, a skill
or a command into Claude Code (`~/.claude/agents`, `~/.claude/skills`, `~/.claude/commands`), or
from the command line:

```bash
cd ~/workspace/ai-agents   && bash cmd-tools-ai-items.sh contact-form-7-tester --install
cd ~/workspace/ai-skills   && bash cmd-tools-ai-items.sh contact-form-7-scenarios --install
cd ~/workspace/ai-commands && bash cmd-tools-ai-items.sh contact-form-7-test --install
```

A prompt is not installed: it is the whole `claude …` launch command of a new session, and the
dashboard's **New screen** form lists it as a template. By hand, fill the placeholders in and run
the command of the file from the folder it names.

The items are written for any AI CLI, with Claude Code as the default shape: the frontmatter and
the file layout are Claude Code's, the body of each item is plain Markdown that names no tool or
feature of one CLI, a command says in words what its arguments are, and the text between the
triple quotes of a prompt can be given to another AI CLI as it is.

Every step phrase the items show is checked against the definitions of the forms' step pack, of the
WordPress pack it brings and of webship-js (`tests/fixtures/step-definitions.txt`), and every command
and flag against the plugin's own, the WordPress plugin's and the workspace's.

## What is tied to the container tool

The builder and the tools call the container tool with plain verbs only (`ddev wp …`, `ddev exec`,
`ddev start`, `ddev launch`): no container is reached by its name, and the tool's own project file is
not read. On DDEV two things are DDEV's by name: the claim file lives in the tool's folder
(`.ddev/config.contact-form-7.yaml`, the place the workspace looks for it), and the addresses the builder
prints (`https://<name>.ddev.site`, the mail catcher at port 8026) are the ones DDEV's router gives a
project. On another runtime the claim is in the `x-webship` block and the addresses are the runtime's
(`rt_url`, `rt_mail_url`).

## Develop it

```bash
npm install     # builds dist/ (TypeScript)
npm run lint
npm test        # the manifest, the builder, the AI items, the functions against a scaffolded project
```

CI runs the same on Node.js 24 and 26, parses every shell script, and runs the plugin's
`features/contact-form-7.feature` against a dashboard with this plugin (and the WordPress plugin it needs)
installed (`webship/workspace/.github/workflows/plugin-browser-suite.yml`).

When the step pack's release line changes, refresh the fixture from a project whose testing stack is
set up: `node <this plugin>/tests/fixtures/refresh-step-definitions.js > <this plugin>/tests/fixtures/step-definitions.txt`.

## Languages

The strings this plugin draws are in `i18n/en.json`, written from the sources by the core's extractor, and translated in `i18n/ar.json`, which the manifest's `translations` ships. On a dashboard drawn in Arabic the plugin's menus, pages and settings labels are in Arabic; an older dashboard shows the English text.

After changing a text a person reads, run `WORKSPACE_APP=<core>/core/workspace-app npm run i18n` and add its translation to each catalog: `npm test` fails on a string that is not in the catalogs.

## Sponsor

Webship-js, its step packs, Webship Workspace and its plugins are free and open source. If they help your team, please [sponsor Webship](https://webship.co/sponsor). Sponsorship keeps them working with every new release of the platforms they test.

## Users and roles

The accounts the plugin makes on a site, the ones a scenario signs in as, each with a real role of WordPress; Contact Form 7 gives its rights by them.

| User | Role | What they can do with the forms |
| --- | --- | --- |
| `administrator` | administrator | Every form, and the integrations |
| `editor` | editor | Adds, edits, copies and deletes forms |
| `author` | author | Reads the list of forms, changes none |

The rights as the plugin documents them: https://contactform7.com/restricting-access-to-the-administration-panel/
