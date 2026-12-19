#!/usr/bin/env bash

# Installed by the Contact Form 7 plugin (plugins.sh --install contact-form-7); __WORKSPACE__ is the workspace it was installed into.
#
# The forms of one site of this workspace, in the project's web container: say what they hold (each form and its
# shortcode), add or cancel the default accounts, add the sample forms, take away what a stopped test run left.
# Nothing here runs on the host.

# Bootstrap.
# Find the workspace tooling from this script, so a fresh clone needs no setup.
WORKSPACE_SCRIPTS="${WORKSPACE_SCRIPTS:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../core/scripts" && pwd)}";
source ${WORKSPACE_SCRIPTS}/bootstrap.sh || exit 1 ;

# Load workspace settings.
eval $(parse_yaml ${WORKSPACE_CONFIG}/workspace.__WORKSPACE__.settings.yml);

# Distribution.
distribution_name="contact-form-7";

ARGPARSE_DESCRIPTION="The forms of a site of __WORKSPACE__: what they hold, the default accounts, the sample forms, a tidy-up"
# The args file comes with the plugin: core/scripts/plugins/contact-form-7/ is where plugins.sh --install puts it.
source ${WORKSPACE_SCRIPTS}/plugins/contact-form-7/args/arg-contact-form-7-forms.sh || exit 1 ;

shift $#;

contact_form_7_forms_tool ;
