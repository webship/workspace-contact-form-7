/**
 * Contact Form 7 for Webship Workspace: a platform plugin, on top of the WordPress plugin.
 *
 * What the package carries is placed by the installer from the manifest: the builder and the forms' tool in the sites
 * folders, their functions and argparse under core/scripts/plugins/contact-form-7/, the forms' first feature and the
 * script that writes the sample forms and their pages beside them, and its AI items (ai/ in this package) in the folder
 * of their kind: the agents in AI Agents, the skill in AI Skills, the command in AI Commands, the prompts in AI Prompts.
 * The plugin needs the WordPress plugin (the manifest's `needs`): its builder starts from that plugin's, and the site's
 * WP-CLI is that plugin's tool. The dashboard needs nothing drawn for it: the builder is in the Build list because it
 * is a cmd-*-project.sh, the row menus are the core's, the AI items are listed like any other. What register() adds is
 * what the assistant is told.
 *
 * Everything the dashboard is asked for goes through `api`; this package requires nothing from the dashboard's own
 * files, so it can be installed from npm and removed without a trace.
 */

import type { PluginApi } from '@webship.co/workspace-plugin-api';

/**
 * The plugin's name: the folder of its scripts. A site of forms is a WordPress project of the container tool: the
 * plugin claims it with .ddev/config.contact-form-7.yaml (or the x-webship block on another runtime), and the core's
 * tools call its functions under contact_form_7 (the name with underscores for dashes).
 */
export const PLATFORM = 'contact-form-7';

/** The name the plugin's shell functions carry: the plugin's name with its dashes made underscores. */
export const FUNCTIONS = 'contact_form_7';

/** The plugin it builds on (a need of the manifest): its builder makes the site, its CLI tool runs WP-CLI. */
export const BASE = 'wordpress';

/** The commands the installer places in every sites folder. */
export const COMMANDS = ['cmd-contact-form-7-project.sh', 'cmd-tools-contact-form-7-forms.sh'];

/** The agents the installer places in the AI Agents folder. */
export const AGENTS = ['contact-form-7-site-builder', 'contact-form-7-tester'];

/** The skill the installer places in the AI Skills folder (a folder each, with its SKILL.md). */
export const SKILLS = ['contact-form-7-scenarios'];

/** The slash command the installer places in the AI Commands folder. */
export const AI_COMMANDS = ['contact-form-7-test'];

/** The prompts the installer places in the AI Prompts folder: each a whole launch command for a new session. */
export const PROMPTS = ['contact-form-7-build-and-test', 'contact-form-7-mail-round'];

/** What the assistant is told about Contact Form 7 in this workspace. */
export function assistantContext(): string {
  return [
    'Contact Form 7 (a plugin, @webship.co/workspace-contact-form-7, on top of the WordPress plugin): a WordPress site with its forms is built with',
    '`bash cmd-contact-form-7-project.sh <name> --install --add-users --sample-forms` from a sites folder (dev, test, sandboxes, demos):',
    'the WordPress plugin\'s builder makes the site, then the free Contact Form 7 plugin is added from the plugin directory (its activation makes its first form),',
    'in a container like every other project: on DDEV by default, at https://<name>.ddev.site/event-registration/ with the site\'s mail at port 8026, or with `--runtime docker|podman|kubernetes|lando|docksal` on that runtime, at the address the build prints;',
    '`--sample-forms` adds the two forms the step pack\'s features name (Contact form 1 on /contact/, the event registration form on /event-registration/, with its two mails),',
    '`--add-users` the default accounts, one per role the forms know (administrator, editor, author).',
    '`bash cmd-tools-contact-form-7-forms.sh <name>` says what the forms hold; with `--add-users`, `--cancel-users`, `--sample-forms` or `--tidy` it changes them.',
    'WP-CLI is the WordPress plugin\'s tool: `bash cmd-tools-wordpress-cli.sh <name> --run "post list --post_type=wpcf7_contact_form"`.',
    '`bash cmd-tools-testing.sh <name>` sets up webship-js with the Contact Form 7 step pack and the WordPress pack it extends; `--run` runs the suite.',
    `For Contact Form 7 work, hand over to the agents ${AGENTS.map((a) => `\`${a}\``).join(' and ')}.`,
    `The plugin also places the skill ${SKILLS.map((a) => `\`${a}\``).join(', ')} (the step pack's phrases, by area) in ai-skills/,`,
    `the command ${AI_COMMANDS.map((a) => `\`/${a} <site>\``).join(', ')} in ai-commands/ and the prompts ${PROMPTS.map((a) => `\`${a}\``).join(' and ')} in ai-prompts/.`,
    'Never run php, wp or composer on the host for a project; never connect a form to an outside service or an account anywhere.',
  ].join(' ');
}

export function register(api: PluginApi): void {
  api.addAssistantContext(assistantContext);
}
