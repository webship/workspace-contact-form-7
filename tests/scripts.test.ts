import test, { after } from 'node:test';
import assert from 'node:assert';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';

// Compiled, these tests run from dist/tests, so the package root is one folder further up.
const PKG = fs.existsSync(path.join(__dirname, '..', 'package.json')) ? path.join(__dirname, '..') : path.join(__dirname, '..', '..');
const FUNCTIONS = path.join(PKG, 'scripts', 'functions', 'fun-contact-form-7.sh');

// The cucumber.js webship-js scaffolds, as far as the testing hook reads it.
const SCAFFOLD = `module.exports = {
  default: {
    requireModule: ['ts-node/register'],
    require: [
      'node_modules/webship-js/tests/step-definitions/**/*.js',          // Webship-js core step definitions.
      'tests/step-definitions/**/*.js',                                  // Your custom step definitions.
    ],
    paths: ['tests/features/**/*.feature'],
    worldParameters: {
      launchUrl: process.env.LAUNCH_URL || 'http://localhost:8080',
    },
  },
};
`;

// What the WordPress plugin's testing hook (@webship.co/workspace-wordpress 1.0.11) writes into that
// scaffold: its pack after webship-js's, and its users registry at the start of worldParameters.
const WORDPRESS_PART = `function testing_configure_wordpress() {
  echo "wordpress hook" >> "\${DDEV_LOG:-/dev/null}" ;
  python3 - "$1" <<'PY'
import re, sys, json
p = sys.argv[1]
pkg = json.load(open(p + '/package.json'))
pkg.setdefault('devDependencies', {})['@webship-js/wordpress-steps'] = '^2.2.0'
open(p + '/package.json', 'w').write(json.dumps(pkg, indent=2) + '\\n')
s = open(p + '/cucumber.js').read()
if 'wordpress-steps' not in s:
    s = s.replace("'node_modules/webship-js/tests/step-definitions/**/*.js',          // Webship-js core step definitions.",
        "'node_modules/webship-js/tests/step-definitions/**/*.js',          // Webship-js core step definitions.\\n      'node_modules/@webship-js/wordpress-steps/tests/step-definitions/**/*.js',")
    s = s.replace("    worldParameters: {\\n", "    worldParameters: {\\n      users: {\\n        admin: { username: process.env.WP_ADMIN_USER || 'administrator', password: process.env.WP_ADMIN_PASSWORD || 'dD.123123ddd' },\\n        editor: { username: process.env.WP_EDITOR_USER || 'editor', password: process.env.WP_EDITOR_PASSWORD || 'dD.123123ddd' },\\n      },\\n")
    open(p + '/cucumber.js', 'w').write(s)
PY
}`;

/**
 * A project folder with the testing stack scaffolded, and the tooling folder the installer would have filled.
 * `kind` says how the project carries its forms: 'claim' (the builder's .ddev/config.contact-form-7.yaml), 'plugin'
 * (the forms plugin in its plugins, at the root or in a docroot), or none.
 */
// Every folder a test makes goes when the tests are done.
const ROOTS: string[] = [];
after(() => {
  for (const root of ROOTS) fs.rmSync(root, { recursive: true, force: true });
});

function project(kind: 'claim' | 'plugin' | 'docroot' | 'none' = 'claim') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'contact-form-7-plugin-'));
  ROOTS.push(root);
  const dir = path.join(root, 'dev', 'site1');
  fs.mkdirSync(path.join(dir, '.ddev'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'cucumber.js'), SCAFFOLD);
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'site1', devDependencies: { 'webship-js': '^2.0.16' } }, null, 2));
  if (kind === 'claim') fs.writeFileSync(path.join(dir, '.ddev', 'config.contact-form-7.yaml'), 'web_environment:\n  - WEBSHIP_WORKSPACE_PLATFORM=contact-form-7\n');
  if (kind === 'plugin' || kind === 'docroot') {
    const plugins = path.join(dir, kind === 'docroot' ? 'web' : '', 'wp-content', 'plugins', 'contact-form-7');
    fs.mkdirSync(plugins, { recursive: true });
    fs.writeFileSync(path.join(plugins, 'wp-contact-form-7.php'), '<?php\n');
  }
  const scripts = path.join(root, 'core', 'scripts');
  fs.mkdirSync(path.join(scripts, 'plugins', 'contact-form-7'), { recursive: true });
  fs.copyFileSync(path.join(PKG, 'testing', 'forms.feature'), path.join(scripts, 'plugins', 'contact-form-7', 'forms.feature'));
  fs.copyFileSync(path.join(PKG, 'scripts', 'form-site.php'), path.join(scripts, 'plugins', 'contact-form-7', 'form-site.php'));
  return { root, dir, scripts };
}

/** Run bash with the plugin's functions sourced and `ddev` replaced by a recorder. */
function bash(script: string, env: Record<string, string> = {}) {
  const r = spawnSync('bash', ['-c', `ddev() { echo "ddev $*" >> "\${DDEV_LOG:-/dev/null}" ; [ "$1 $2" = "wp eval" ] && echo "wp eval got $(( $# - 2 )) argument(s)" >> "\${DDEV_LOG:-/dev/null}" ; [ "$1 $2" = "wp eval-file" ] && echo "the script is there: $(ls -a | grep -c '^\\.webship-form-site\\.php$')" >> "\${DDEV_LOG:-/dev/null}" ; return 0 ; }\nsource ${FUNCTIONS}\n${script}`],
    { encoding: 'utf8', env: { ...process.env, ...env } });
  return r;
}

test('the default accounts are one per role the forms know, with example addresses and the names the site shows', () => {
  const r = bash('set_contact_form_7_users ; for u in "${users[@]}" ; do n="user_${u}_name" ; m="user_${u}_mail" ; p="user_${u}_password" ; l="user_${u}_role" ; f="user_${u}_fullname" ; echo "${!n}|${!m}|${!p}|${!l}|${!f}" ; done');
  assert.strictEqual(r.status, 0, r.stderr);
  const rows = r.stdout.trim().split('\n').map((l) => l.split('|'));
  assert.deepStrictEqual(rows.map((x) => x[0]), ['administrator', 'editor', 'author']);
  assert.deepStrictEqual(rows.map((x) => x[3]), ['administrator', 'editor', 'author'], 'each account has the role of its name: the plugin gives its rights by role');
  assert.deepStrictEqual(rows.map((x) => x[4]), ['Administrator Test', 'Editor Test', 'Author Test']);
  for (const [name, mail, password] of rows) {
    assert.strictEqual(mail, `${name}@example.com`);
    assert.ok(password.length >= 8);
  }
});

test('a site of forms carries the builder\'s claim, or the forms plugin in its plugins; a plain site is not one', () => {
  assert.strictEqual(bash(`contact_form_7_is_project ${project('claim').dir}`).status, 0);
  assert.strictEqual(bash(`contact_form_7_is_project ${project('plugin').dir}`).status, 0);
  assert.strictEqual(bash(`contact_form_7_is_project ${project('docroot').dir}`).status, 0, 'the plugin in a docroot counts too');
  assert.strictEqual(bash(`contact_form_7_is_project ${project('none').dir}`).status, 1);
});

test('the accounts get their role on the site and the names the site shows; cancelled, they go', () => {
  const p = project();
  const log = path.join(p.root, 'ddev.log');
  const env = { WORKSPACE_ROOT: p.root, WORKSPACE_SCRIPTS: p.scripts, doc_name: 'dev', PROJECT_NAME: 'site1', DDEV_LOG: log };
  let r = bash('set_contact_form_7_users ; add_contact_form_7_users', env);
  assert.strictEqual(r.status, 0, r.stderr + r.stdout);
  const written = fs.readFileSync(log, 'utf8');
  // The recorder answers "wp user get" with success: each account is there already, and gets its role and its name.
  assert.match(written, /^ddev wp user set-role administrator administrator$/m);
  assert.match(written, /^ddev wp user set-role editor editor$/m);
  assert.match(written, /^ddev wp user set-role author author$/m);
  assert.match(written, /^ddev wp user update author --display_name=Author Test$/m);
  assert.doesNotMatch(written, /wp user create/, 'an account that is there is not made again');
  assert.match(r.stdout, /Display name: Editor Test/);
  fs.writeFileSync(log, '');
  r = bash('set_contact_form_7_users ; cancel_contact_form_7_users', env);
  assert.strictEqual(r.status, 0, r.stderr + r.stdout);
  const cancelled = fs.readFileSync(log, 'utf8');
  for (const name of ['administrator', 'editor', 'author']) assert.match(cancelled, new RegExp(`^ddev wp user delete ${name} --yes$`, 'm'));
  // The sample forms and their pages are not the accounts': nothing else is deleted.
  assert.doesNotMatch(cancelled, /eval-file|post delete/);
});

test('an account that is not there is made with its role and its name', () => {
  const p = project();
  const log = path.join(p.root, 'ddev.log');
  // "wp user get" answers no: the account is made.
  const r = bash('ddev() { echo "ddev $*" >> "$DDEV_LOG" ; [ "$1 $2 $3" = "wp user get" ] && return 1 ; return 0 ; } ; set_contact_form_7_users ; add_contact_form_7_users',
    { WORKSPACE_ROOT: p.root, WORKSPACE_SCRIPTS: p.scripts, doc_name: 'dev', PROJECT_NAME: 'site1', DDEV_LOG: log });
  assert.strictEqual(r.status, 0, r.stderr + r.stdout);
  const written = fs.readFileSync(log, 'utf8');
  assert.match(written, /^ddev wp user create editor editor@example\.com --role=editor --user_pass=\S+ --display_name=Editor Test$/m);
  assert.match(written, /^ddev wp user create author author@example\.com --role=author --user_pass=\S+ --display_name=Author Test$/m);
});

test('the builder makes the site with the WordPress plugin\'s builder, claims it, then adds the forms plugin, the accounts and the forms', () => {
  const p = project('none');
  const log = path.join(p.root, 'ddev.log');
  const env = { WORKSPACE_ROOT: p.root, WORKSPACE_SCRIPTS: p.scripts, doc_name: 'dev', PROJECT_NAME: 'site1', DDEV_LOG: log, account_name: 'webmaster' };
  const r = bash(`trim_project_name() { :; } ; wordpress_build() { echo "wordpress_build VERSION=$VERSION ADD_USERS=$ADD_USERS LAUNCH=$LAUNCH" >> "$DDEV_LOG" ; } ; INSTALL=yes ADD_USERS=yes SAMPLE_FORMS=yes LAUNCH=no VERSION=6.2.6 WORDPRESS_VERSION=7.1.5 contact_form_7_build`, env);
  assert.strictEqual(r.status, 0, r.stderr + r.stdout);
  const written = fs.readFileSync(log, 'utf8');
  const lines = written.split('\n');
  const at = (re: RegExp) => lines.findIndex((l) => re.test(l));
  assert.match(written, /^wordpress_build VERSION=7\.1\.5 ADD_USERS=no LAUNCH=no$/m, 'the WordPress builder gets WordPress\'s version, and leaves the accounts and the browser to this builder');
  const claim = fs.readFileSync(path.join(p.dir, '.ddev', 'config.contact-form-7.yaml'), 'utf8');
  assert.match(claim, /^web_environment:\n  - WEBSHIP_WORKSPACE_PLATFORM=contact-form-7$/m, 'the claim of the plugin on the project');
  assert.ok(at(/wp rewrite structure \/%postname%\//) > at(/^wordpress_build/), 'pretty addresses after the site');
  assert.ok(at(/wp plugin install contact-form-7 --version=6\.2\.6 --activate/) > at(/wp rewrite structure/), 'then the forms plugin, activated: its first form');
  assert.ok(at(/wp user set-role editor editor/) > at(/wp plugin install contact-form-7/), 'then the accounts');
  assert.ok(at(/wp eval-file \.webship-form-site\.php content/) > at(/wp plugin install contact-form-7/), 'the sample forms once the plugin is active');
  assert.strictEqual((written.match(/^the script is there: 1$/gm) || []).length, 1, 'the script is in the project while it runs');
  assert.ok(at(/wp rewrite flush/) > at(/wp eval-file \.webship-form-site\.php content/), 'the rules written again at the end');
  assert.deepStrictEqual(fs.readdirSync(p.dir).filter((f) => f.startsWith('.webship-')), [], 'the script is gone from the project afterwards');
  assert.match(r.stdout, /event-registration\//, 'the address of the registration form is printed');
  assert.match(r.stdout, /site1\.ddev\.site:8026/, 'and the mail catcher\'s');
});

test('without --install the forms plugin is put in the plugins, and the claim is written', () => {
  const p = project('none');
  const log = path.join(p.root, 'ddev.log');
  const r = bash('trim_project_name() { :; } ; wordpress_build() { :; } ; INSTALL=no ADD_USERS=yes SAMPLE_FORMS=yes LAUNCH=no VERSION=latest contact_form_7_build',
    { WORKSPACE_ROOT: p.root, WORKSPACE_SCRIPTS: p.scripts, doc_name: 'dev', PROJECT_NAME: 'site1', DDEV_LOG: log });
  assert.strictEqual(r.status, 0, r.stderr + r.stdout);
  assert.match(fs.readFileSync(log, 'utf8'), /^ddev exec curl -fsSL https:\/\/downloads\.wordpress\.org\/plugin\/contact-form-7\.latest-stable\.zip /m);
  assert.doesNotMatch(fs.readFileSync(log, 'utf8'), /wp plugin install|wp eval-file/, 'nothing is installed on a site that is not there yet');
  assert.match(r.stdout, /--add-users needs --install/);
  assert.match(r.stdout, /--sample-forms needs --install/);
  assert.ok(fs.existsSync(path.join(p.dir, '.ddev', 'config.contact-form-7.yaml')));
});

test('the builder says so, and stops, when the WordPress plugin is not here', () => {
  const p = project('none');
  const r = bash('trim_project_name() { :; } ; INSTALL=yes contact_form_7_build', { WORKSPACE_ROOT: p.root, WORKSPACE_SCRIPTS: p.scripts, doc_name: 'dev', PROJECT_NAME: 'site1' });
  assert.strictEqual(r.status, 1);
  assert.match(r.stdout, /builds on the WordPress plugin, which is not installed here/);
  assert.match(r.stdout, /plugins\.sh --install wordpress/);
});

test('the forms\' tool runs the first of its flags, and says what the forms hold without one', () => {
  const p = project();
  const log = path.join(p.root, 'ddev.log');
  const env = { WORKSPACE_ROOT: p.root, WORKSPACE_SCRIPTS: p.scripts, doc_name: 'dev', PROJECT_NAME: 'site1', DDEV_LOG: log };
  const run = (flags: string) => {
    fs.writeFileSync(log, '');
    const r = bash(`trim_project_name() { :; } ; ADD_USERS=no CANCEL_USERS=no SAMPLE_FORMS=no TIDY=no ; ${flags} contact_form_7_forms_tool`, env);
    assert.strictEqual(r.status, 0, r.stderr + r.stdout);
    return fs.readFileSync(log, 'utf8');
  };
  assert.match(run(''), /^ddev wp eval-file \.webship-form-site\.php status$/m);
  assert.match(run('SAMPLE_FORMS=yes'), /^ddev wp eval-file \.webship-form-site\.php content$/m);
  assert.match(run('TIDY=yes'), /^ddev wp eval-file \.webship-form-site\.php reset$/m);
  assert.match(run('ADD_USERS=yes'), /^ddev wp user set-role editor editor$/m);
  assert.match(run('CANCEL_USERS=yes'), /^ddev wp user delete author --yes$/m);
  assert.doesNotMatch(run('ADD_USERS=yes SAMPLE_FORMS=yes'), /eval-file \.webship-form-site\.php content/, 'one thing at a time: the first flag');
});

test('the testing hook runs the WordPress plugin\'s part first, then adds the forms\' pack and handles to its registry, once', () => {
  const p = project();
  const log = path.join(p.root, 'ddev.log');
  const run = () => bash(`${WORDPRESS_PART}\ncd ${p.dir} && testing_configure_contact_form_7 ${p.dir}`, { WORKSPACE_ROOT: p.root, WORKSPACE_SCRIPTS: p.scripts, doc_name: 'dev', PROJECT_NAME: 'site1', DDEV_LOG: log });
  const r = run();
  assert.strictEqual(r.status, 0, r.stderr + r.stdout);
  assert.match(fs.readFileSync(log, 'utf8'), /^wordpress hook$/m, 'the WordPress plugin\'s hook ran');
  const pkg = JSON.parse(fs.readFileSync(path.join(p.dir, 'package.json'), 'utf8'));
  assert.strictEqual(pkg.devDependencies['@webship-js/contact-form-7-steps'], '^2.0.0');
  assert.strictEqual(pkg.devDependencies['@webship-js/wordpress-steps'], '^2.2.0', 'the base pack stays');
  const cucumber = fs.readFileSync(path.join(p.dir, 'cucumber.js'), 'utf8');
  const lines = cucumber.split('\n');
  const base = lines.findIndex((l) => l.includes('node_modules/@webship-js/wordpress-steps/tests/step-definitions'));
  assert.strictEqual(lines[base + 1], "      'node_modules/@webship-js/contact-form-7-steps/tests/step-definitions/**/*.js',", 'the forms\' pack right after the WordPress pack, in the same profile');
  assert.doesNotMatch(cucumber, /webship-workspace profile/, 'no profile of its own: the extension goes with its base');
  assert.match(cucumber, /author: \{ username: process\.env\.WP_AUTHOR_USER \|\| 'author', password: process\.env\.WP_AUTHOR_PASSWORD \|\| '[^']+', email: 'author@example\.com', name: 'Author Test' \},/);
  assert.match(cucumber, /^\s*editor: \{ username: process\.env\.WP_EDITOR_USER \|\| 'editor', password: [^\n]*, email: 'editor@example\.com', name: 'Editor Test' \},$/m, 'the WordPress plugin\'s editor gets the address the mail steps read and the name the site shows');
  assert.strictEqual((cucumber.match(/^\s*admin: \{/gm) || []).length, 1, 'the WordPress plugin\'s admin stays the only one');
  assert.match(cucumber, /^\s*admin: \{ username: process\.env\.WP_ADMIN_USER \|\| 'administrator', password: [^\n]*, email: 'administrator@example\.com', name: 'Administrator Test' \},$/m, 'and gets the address and the name the site shows');
  assert.doesNotMatch(cucumber, /mailUrl:/, 'the mail catcher is the pack\'s default: port 8026 of the site');
  assert.match(cucumber, /tags: process\.env\.CUCUMBER_TAGS \|\| 'not @wip and not @must-fail',/);
  // Still a module node can load, with one registry where webship-js reads it.
  const loaded = spawnSync(process.execPath, ['-e', `const c = require(${JSON.stringify(path.join(p.dir, 'cucumber.js'))}).default; console.log(JSON.stringify([c.require, Object.keys(c.worldParameters.users), c.tags, c.worldParameters.users.admin.email, c.worldParameters.users.author.name]))`], { encoding: 'utf8', env: { ...process.env, LAUNCH_URL: 'https://site1.ddev.site' } });
  assert.strictEqual(loaded.status, 0, loaded.stderr);
  const [requires, handles, tags, adminMail, authorName] = JSON.parse(loaded.stdout);
  assert.strictEqual(requires.length, 4);
  assert.deepStrictEqual(handles.sort(), ['admin', 'author', 'editor']);
  assert.match(tags, /not @must-fail/);
  assert.strictEqual(adminMail, 'administrator@example.com');
  assert.strictEqual(authorName, 'Author Test');
  assert.ok(fs.existsSync(path.join(p.dir, 'tests', 'features', 'forms.feature')));
  // Again, after a person changed the feature: nothing is doubled, nothing is reset.
  fs.writeFileSync(path.join(p.dir, 'tests', 'features', 'forms.feature'), 'Feature: mine\n');
  assert.strictEqual(run().status, 0);
  assert.strictEqual(fs.readFileSync(path.join(p.dir, 'cucumber.js'), 'utf8'), cucumber);
  assert.strictEqual(fs.readFileSync(path.join(p.dir, 'tests', 'features', 'forms.feature'), 'utf8'), 'Feature: mine\n');
});

test('the WordPress plugin\'s first feature is left as that plugin wrote it', () => {
  const p = project();
  const features = path.join(p.dir, 'tests', 'features');
  fs.mkdirSync(features, { recursive: true });
  const wordpress = 'Feature: The site\n\n  Scenario: An anonymous visitor has no session\n    Given I am an anonymous user\n    And I am on the homepage\n    Then I should not see the admin bar\n    And I should not be logged in\n';
  fs.writeFileSync(path.join(features, 'site.feature'), wordpress);
  const r = bash(`${WORDPRESS_PART}\ncd ${p.dir} && testing_configure_contact_form_7 ${p.dir}`, { WORKSPACE_ROOT: p.root, WORKSPACE_SCRIPTS: p.scripts, doc_name: 'dev', PROJECT_NAME: 'site1' });
  assert.strictEqual(r.status, 0, r.stderr + r.stdout);
  assert.strictEqual(fs.readFileSync(path.join(features, 'site.feature'), 'utf8'), wordpress, 'a visitor of the forms has no toolbar either');
});

test('without the WordPress plugin\'s hook, the testing hook writes the whole registry itself', () => {
  const p = project('plugin');
  const r = bash(`cd ${p.dir} && testing_configure_contact_form_7 ${p.dir}`, { WORKSPACE_ROOT: p.root, WORKSPACE_SCRIPTS: p.scripts, doc_name: 'dev', PROJECT_NAME: 'site1' });
  assert.strictEqual(r.status, 0, r.stderr + r.stdout);
  const cucumber = fs.readFileSync(path.join(p.dir, 'cucumber.js'), 'utf8');
  const lines = cucumber.split('\n');
  const core = lines.findIndex((l) => l.includes('node_modules/webship-js/tests/step-definitions'));
  assert.strictEqual(lines[core + 1], "      'node_modules/@webship-js/contact-form-7-steps/tests/step-definitions/**/*.js',", 'after webship-js: the pack loads the WordPress pack itself');
  const loaded = spawnSync(process.execPath, ['-e', `console.log(Object.keys(require(${JSON.stringify(path.join(p.dir, 'cucumber.js'))}).default.worldParameters.users).join(','))`], { encoding: 'utf8' });
  assert.strictEqual(loaded.stdout.trim(), 'admin,editor,author');
});

test('the testing hook leaves a project without the forms alone', () => {
  const p = project('none');
  const r = bash(`cd ${p.dir} && testing_configure_contact_form_7 ${p.dir}`, { WORKSPACE_ROOT: p.root, WORKSPACE_SCRIPTS: p.scripts, doc_name: 'dev', PROJECT_NAME: 'site1' });
  assert.strictEqual(r.status, 0);
  assert.strictEqual(r.stdout, '');
  assert.strictEqual(fs.readFileSync(path.join(p.dir, 'cucumber.js'), 'utf8'), SCAFFOLD);
  assert.ok(!fs.existsSync(path.join(p.dir, 'tests')));
});

test('the user tools refuse a project without the forms', () => {
  const p = project('none');
  const r = bash('set_contact_form_7_users ; add_contact_form_7_users', { WORKSPACE_ROOT: p.root, doc_name: 'dev', PROJECT_NAME: 'site1' });
  assert.strictEqual(r.status, 1);
  assert.match(r.stdout, /is not a site of forms/);
});

test('the first feature names no platform in a step, and no password; it is not named after the site\'s first feature', () => {
  const feature = fs.readFileSync(path.join(PKG, 'testing', 'forms.feature'), 'utf8');
  const steps = feature.split('\n').filter((l) => /^\s*(Given|When|Then|And|But) /.test(l));
  assert.ok(steps.length >= 10);
  for (const s of steps) assert.doesNotMatch(s, /contact-form-7|wordpress/i, s);
  assert.doesNotMatch(feature, /password "/);
  assert.doesNotMatch(feature, /user create|I register/i, 'a suite never creates an account');
  // The WordPress plugin's hook writes tests/features/site.feature: this one goes beside it, and the WordPress one is
  // never written or changed by this plugin.
  const functions = fs.readFileSync(FUNCTIONS, 'utf8');
  assert.match(functions, /tests\/features\/forms\.feature/);
  assert.doesNotMatch(functions, /site\.feature/);
});

// ---- The runtimes: DDEV as before, and Docker Compose, Podman, Kubernetes, Lando and Docksal through the core's layer ----

const ADDRESSES: Record<string, string> = {
  docker: 'http://127.0.0.1:41234', podman: 'http://127.0.0.1:41234', lando: 'http://127.0.0.1:41234',
  kubernetes: 'http://172.18.0.2:30080', docksal: 'http://site1.docksal.site',
};

/**
 * The builder in a throwaway workspace, with `ddev` replaced by a recorder, the WordPress plugin's builder by a
 * stand-in that makes the folder (as `ddev config` does), and the core's layer by stand-ins: `layer` is the runtime
 * it answers with (runtime_of, rt_url, rt_claim), or '' for a core that has no layer yet.
 */
function build(layer: string, env: Record<string, string> = {}) {
  const p = project('none');
  fs.rmSync(p.dir, { recursive: true });
  const log = path.join(p.root, 'ddev.log');
  const address = ADDRESSES[layer] || '';
  const stand = [
    'trim_project_name() { :; }',
    `wordpress_build() { echo "wordpress_build RUNTIME=$RUNTIME" >> "$DDEV_LOG" ; mkdir -p "$WORKSPACE_ROOT/$doc_name/$PROJECT_NAME" ; [ "\${RUNTIME_ANSWER:-ddev}" == ddev ] && mkdir -p "$WORKSPACE_ROOT/$doc_name/$PROJECT_NAME/.ddev" && touch "$WORKSPACE_ROOT/$doc_name/$PROJECT_NAME/.ddev/config.yaml" ; return 0 ; }`,
    layer ? `runtime_of() { echo "\${RUNTIME_ANSWER}" ; } ; rt_url() { [ "\${RUNTIME_ANSWER}" == ddev ] && echo "https://\${PROJECT_NAME}.ddev.site" || echo "${address}" ; } ; rt_claim() { echo "rt_claim $* in $(basename "$PWD")" >> "$DDEV_LOG" ; }` : '',
    'contact_form_7_build',
  ].join('\n');
  const r = bash(stand, { WORKSPACE_ROOT: p.root, WORKSPACE_SCRIPTS: p.scripts, doc_name: 'dev', PROJECT_NAME: 'site1', DDEV_LOG: log,
    account_name: 'webmaster', INSTALL: 'yes', ADD_USERS: 'no', SAMPLE_FORMS: 'no', LAUNCH: 'no', VERSION: 'latest',
    RUNTIME: '_none_', RUNTIME_ANSWER: layer || 'ddev', ...env });
  const calls = fs.existsSync(log) ? fs.readFileSync(log, 'utf8').trim().split('\n').filter((c) => /^(ddev|rt_claim|wordpress_build) /.test(c)) : [];
  return { r, calls, dir: path.join(p.root, 'dev', 'site1') };
}

test('on DDEV the build is what it was: the same commands with the layer and without it, the claim in .ddev/', () => {
  const without = build('');
  const withLayer = build('ddev');
  for (const b of [without, withLayer]) {
    assert.strictEqual(b.r.status, 0, b.r.stderr + b.r.stdout);
    assert.match(b.r.stdout, /Go to https:\/\/site1\.ddev\.site, and https:\/\/site1\.ddev\.site\/wp-admin as webmaster/);
    assert.ok(fs.existsSync(path.join(b.dir, '.ddev', 'config.contact-form-7.yaml')), 'the claim of the plugin, in the container tool\'s folder');
    assert.ok(!b.calls.some((c) => c.startsWith('rt_claim ')), 'nothing is claimed through the layer on DDEV');
  }
  assert.deepStrictEqual(withLayer.calls, without.calls);
});

test('on Docker Compose, Podman, Kubernetes, Lando and Docksal the plugin claims the site through the layer and prints the runtime\'s address', () => {
  for (const runtime of Object.keys(ADDRESSES)) {
    const address = ADDRESSES[runtime];
    const b = build(runtime, { RUNTIME: runtime });
    assert.strictEqual(b.r.status, 0, runtime + ': ' + b.r.stderr + b.r.stdout);
    assert.strictEqual(b.calls[0], `wordpress_build RUNTIME=${runtime}`, `${runtime}: the WordPress builder builds on the runtime asked for`);
    assert.strictEqual(b.calls[1], 'rt_claim contact-form-7 in site1', `${runtime}: the claim, right after the site`);
    assert.ok(!fs.existsSync(path.join(b.dir, '.ddev')), `${runtime}: nothing of DDEV's is written`);
    assert.match(b.r.stdout, new RegExp(`Go to ${address.replace(/[.]/g, '\\.')}, and ${address.replace(/[.]/g, '\\.')}/wp-admin as webmaster`), runtime);
    assert.doesNotMatch(b.r.stdout, /ddev\.site/, runtime);
  }
});

test('--runtime on a workspace without the runtime layer is refused, never built on DDEV in silence', () => {
  const b = build('', { RUNTIME: 'docker' });
  assert.strictEqual(b.r.status, 1);
  assert.match(b.r.stdout, /--runtime docker needs a Webship Workspace with the container runtimes \(webship\/workspace#694\)/);
  assert.deepStrictEqual(b.calls, [], 'nothing is built');
});

test('the builder takes --runtime, with the runtimes of the core\'s own builders', () => {
  const args = fs.readFileSync(path.join(PKG, 'scripts', 'args', 'arg-contact-form-7.sh'), 'utf8');
  assert.match(args, /parser\.add_argument\('--runtime',\s*dest='RUNTIME',\s*default="_none_",\s*choices=\['ddev', 'docker', 'podman', 'kubernetes', 'lando', 'docksal'\]/);
});

test('a site of forms is known on every runtime: the claim in the x-webship block, through the core\'s layer', () => {
  const p = project('none');
  fs.rmSync(path.join(p.dir, '.ddev'), { recursive: true });
  fs.writeFileSync(path.join(p.dir, 'compose.yaml'), 'x-webship:\n  runtime: docker\n  type: wordpress\n  platform: contact-form-7\n');
  const layer = 'rt_is_platform() { grep -qE "^  (type|platform): $2$" "$1/compose.yaml" 2>/dev/null ; } ; ';
  assert.strictEqual(bash(`${layer} contact_form_7_is_project ${p.dir}`).status, 0, 'claimed: a site of forms');
  fs.writeFileSync(path.join(p.dir, 'compose.yaml'), 'x-webship:\n  runtime: docker\n  type: wordpress\n');
  assert.strictEqual(bash(`${layer} contact_form_7_is_project ${p.dir}`).status, 1, 'a plain WordPress site is not one');
  assert.strictEqual(bash(`contact_form_7_is_project ${p.dir}`).status, 1, 'and without the layer, nothing claims it');
});

test('a core that looks for the functions by the dashed name finds them (webship/workspace#1154)', () => {
  const p = project();
  const log = path.join(p.root, 'ddev.log');
  const env = { WORKSPACE_ROOT: p.root, WORKSPACE_SCRIPTS: p.scripts, doc_name: 'dev', PROJECT_NAME: 'site1', DDEV_LOG: log };
  // As fun-users.sh does it: declare -f <verb>_${distribution_name}_users, then calls it.
  const r = bash('distribution_name=contact-form-7 ; for verb in set add cancel ; do declare -f ${verb}_${distribution_name}_users > /dev/null || { echo "no ${verb}" ; exit 1 ; } ; done ; set_${distribution_name}_users ; echo "${users[*]}" ; cancel_${distribution_name}_users', env);
  assert.strictEqual(r.status, 0, r.stderr + r.stdout);
  assert.match(r.stdout, /^administrator editor author$/m);
  assert.match(fs.readFileSync(log, 'utf8'), /^ddev wp user delete author --yes$/m, 'the cancel of the dashed name deletes the accounts, never runs drush');
  assert.doesNotMatch(fs.readFileSync(log, 'utf8'), /drush/);
});
