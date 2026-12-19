#!/usr/bin/env bash

# workspace-name: Contact Form 7 (forms on WordPress)

# Installed by the Contact Form 7 plugin (plugins.sh --install contact-form-7); __WORKSPACE__ is the workspace it was installed into.
#
# Build a WordPress site with its forms in a container: the WordPress plugin's builder makes the site (the latest
# WordPress, or the one --wordpress-version names), then the free Contact Form 7 plugin is added from the plugin
# directory, on DDEV by default or on the runtime --runtime names. With --install Contact Form 7 is activated (its first
# form); with --add-users the default accounts, one per role the forms know; with --sample-forms the two forms and
# their pages the step pack's features name. The forms' own tool is cmd-tools-contact-form-7-forms.sh; WP-CLI is the
# WordPress plugin's tool: bash cmd-tools-wordpress-cli.sh <name> --run "post list --post_type=wpcf7_contact_form".

# Bootstrap.
# Find the workspace tooling from this script, so a fresh clone needs no setup.
WORKSPACE_SCRIPTS="${WORKSPACE_SCRIPTS:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../core/scripts" && pwd)}";
source ${WORKSPACE_SCRIPTS}/bootstrap.sh || exit 1 ;

# Load workspace settings.
eval $(parse_yaml ${WORKSPACE_CONFIG}/workspace.__WORKSPACE__.settings.yml);

# Set the versions: of Contact Form 7 (--version) and of WordPress (--wordpress-version).
site_version="latest";
wordpress_version="latest";

# Distribution.
distribution_name="contact-form-7";
distribution_title="Contact Form 7";
distribution_webroot="";

ARGPARSE_DESCRIPTION="Build a WordPress site with ${distribution_title} forms in __WORKSPACE__"
# The args file comes with the plugin: core/scripts/plugins/contact-form-7/ is where plugins.sh --install puts it.
source ${WORKSPACE_SCRIPTS}/plugins/contact-form-7/args/arg-contact-form-7.sh || exit 1 ;

shift $#;

contact_form_7_build ;
