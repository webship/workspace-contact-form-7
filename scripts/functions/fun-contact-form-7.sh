#!/usr/bin/env bash

# Contact Form 7 for the Webship Workspace: build a WordPress site with its forms, add its default accounts (one per
# role the forms know), add the sample forms, and wire its step pack into the testing setup, next to the WordPress step
# pack it extends.
#
# Placed by `plugins.sh --install contact-form-7` in core/scripts/plugins/contact-form-7/functions/, where bootstrap
# sources it with the core's own functions and the WordPress plugin's: this plugin needs @webship.co/workspace-wordpress,
# and its builder starts from that plugin's wordpress_build. Everything runs in the project's container (DDEV by
# default: `ddev wp …`), never on the host. The container tool writes the database settings, so nothing here writes any.
#
# The plugin's activation makes its first form ("Contact form 1"). The sample forms (that one, and the event
# registration form with a field of each kind, its two mails and its messages) and the pages that show them are written
# with the plugin's own functions by form-site.php (beside these functions), run with WP-CLI in the container:
#   bash cmd-tools-wordpress-cli.sh <site> --run "post list --post_type=wpcf7_contact_form"
# The site's mail goes to the container tool's mail catcher (Mailpit on DDEV), where the step pack's mail steps read it.
#
# A site of forms is a project of the type `wordpress`. The builder leaves the claim of this plugin on the project, by
# which the core's tools take the test users of the forms for it instead of the WordPress list:
# .ddev/config.contact-form-7.yaml on DDEV, `platform: contact-form-7` in the x-webship block on another runtime.
#
# The runtimes: a site is built on DDEV, or with --runtime on Docker Compose, Podman, Kubernetes, Lando or Docksal. The
# WordPress plugin's builder makes the site on that runtime, and the commands here are the same on each: `ddev <verb>`
# is DDEV itself on a DDEV project, and on another runtime the core's layer (fun-runtime.sh) gives the verb its
# meaning. What differs is behind contact_form_7_runtime: the address (contact_form_7_url) and where the claim is.
#
# The plugin's name has dashes; its functions carry it with underscores (contact_form_7). The core's tools look for:
#   set_contact_form_7_users          the default accounts        (cmd-tools-add-users.sh <project> contact-form-7)
#   add_contact_form_7_users          create them with WP-CLI     (the same tool, and --add-users of the builder)
#   cancel_contact_form_7_users       delete them                 (cmd-tools-cancel-users.sh <project> contact-form-7)
#   testing_configure_contact_form_7  the step pack in the testing stack (cmd-tools-testing.sh <project>)
# A core that looks for the dashed names (set_contact-form-7_users, …; webship/workspace#1154 for the cancel) finds
# them too: each is a name for the function above it.

# The step pack a site of forms is tested with, and the release line it is required at. It brings the WordPress step
# pack along; the WordPress plugin's hook adds that one too.
readonly CONTACT_FORM_7_STEPS_PACKAGE='@webship-js/contact-form-7-steps';
readonly CONTACT_FORM_7_STEPS_VERSION='^2.0.0';

# The default accounts: one per role the forms know, the ones a scenario logs in as. Accounts are configuration,
# created once on the site; a test suite never creates or deletes one.
#   administrator  an administrator of the site (a second one: the installer's is the workspace account): every form,
#                  and the integrations
#   editor         an editor: adds, edits, copies and deletes forms
#   author         an author: reads the list of forms, changes none
# The name the site shows is "<Login> Test" ("Editor Test").
function set_contact_form_7_users() {
  users=(administrator editor author);
  local user ;
  for user in "${users[@]}" ; do
    printf -v "user_${user}_name" '%s' "${user}" ;
    printf -v "user_${user}_mail" '%s' "${user}@example.com" ;
    printf -v "user_${user}_password" '%s' 'dD.123123ddd' ;
    printf -v "user_${user}_role" '%s' "${user}" ;
    printf -v "user_${user}_fullname" '%s' "${user^} Test" ;
  done
}
function set_contact-form-7_users() {
  set_contact_form_7_users ;
}

# The runtime of the project in this folder, or of a new build (--runtime, else the workspace's setting, else DDEV). A
# core without the runtime layer has DDEV only.
function contact_form_7_runtime() {
  if declare -f runtime_of > /dev/null ; then runtime_of ; else echo 'ddev' ; fi
}

# The address of the site in this folder: https://<name>.ddev.site on DDEV, http://127.0.0.1:<port> on Docker Compose,
# Podman and Lando, the node's address and a port on Kubernetes, http://<name>.docksal.site on Docksal. Asked once the
# project is configured.
function contact_form_7_url() {
  if declare -f rt_url > /dev/null ; then rt_url ; else echo "https://${PROJECT_NAME}.ddev.site" ; fi
}

# Is this folder a site of forms? The builder leaves its claim in it (the file on DDEV, the x-webship block on another
# runtime: the core's rt_is_platform reads both); a WordPress project that got the plugin another way has the plugin's
# folder, at its root or in its docroot.
function contact_form_7_is_project() {
  local project_path="$1" ;
  [ -f "${project_path}/.ddev/config.contact-form-7.yaml" ] && return 0 ;
  if declare -f rt_is_platform > /dev/null ; then
    rt_is_platform "${project_path}" contact-form-7 && return 0 ;
  fi
  [ -f "${project_path}/wp-content/plugins/contact-form-7/wp-contact-form-7.php" ] && return 0 ;
  compgen -G "${project_path}/*/wp-content/plugins/contact-form-7/wp-contact-form-7.php" > /dev/null ;
}

# Go to the project a tool was asked about, or say why not.
function contact_form_7_enter_project() {
  local project_path="${WORKSPACE_ROOT}/${doc_name}/${PROJECT_NAME}";
  if [ ! -d "${project_path}" ] ; then
    echo "No project ${PROJECT_NAME} in ${WORKSPACE_ROOT}/${doc_name}." ;
    return 1 ;
  fi
  if ! contact_form_7_is_project "${project_path}" ; then
    echo "${doc_name}/${PROJECT_NAME} is not a site of forms: a WordPress project with Contact Form 7 in its plugins." ;
    return 1 ;
  fi
  cd "${project_path}" || return 1 ;
}

# The claim of this plugin on a project, in the folder of the container tool: a config overlay with one key the web
# container does not use, the name of the platform the project was built as. The core's tools read the file's name: a
# project that carries config.<plugin>.yaml takes the test users of that plugin.
function contact_form_7_write_claim() {
  local project_path="$1" ;
  mkdir -p "${project_path}/.ddev" || return 1 ;
  cat > "${project_path}/.ddev/config.contact-form-7.yaml" <<'YAMLEOF'
# Written by the Contact Form 7 plugin of the Webship Workspace (cmd-contact-form-7-project.sh).
#
# It is the plugin's claim on this project: the workspace's tools take the test users of the forms for it
# (cmd-tools-add-users.sh <project> contact-form-7) instead of the WordPress list. The key below is in the environment
# of the web container from its next start; nothing of the site reads it.
web_environment:
  - WEBSHIP_WORKSPACE_PLATFORM=contact-form-7
YAMLEOF
}

# Run form-site.php in the site, in the project folder: the sample forms and their pages, a reset, a status, the
# counts, each written or read with the plugin's own functions.
function contact_form_7_form_site() {
  local script="${WORKSPACE_SCRIPTS}/plugins/contact-form-7/form-site.php" status ;
  if [ ! -f "${script}" ] ; then
    echo "The Contact Form 7 plugin's form-site.php is not at ${script}: install the plugin again (plugins.sh --install contact-form-7)." ;
    return 1 ;
  fi
  cp "${script}" .webship-form-site.php || return 1 ;
  ddev wp eval-file .webship-form-site.php "$@" < /dev/null ;
  status=$? ;
  rm -f .webship-form-site.php ;
  return ${status} ;
}

# Build a site of forms from nothing: the WordPress plugin's builder makes the site, then Contact Form 7 is added.
function contact_form_7_build() {
  trim_project_name ;
  local base_url runtime ;
  runtime="$(contact_form_7_runtime)" ;
  if [ "${RUNTIME:-_none_}" != '_none_' ] && [ "${RUNTIME}" != "${runtime}" ] ; then
    echo "--runtime ${RUNTIME} needs a Webship Workspace with the container runtimes (webship/workspace#694): update the workspace, or build on DDEV." ;
    exit 1 ;
  fi
  local contact_form_7_version="${VERSION:-${site_version:-latest}}" ;
  local add_users="${ADD_USERS}" launch="${LAUNCH}" ;

  if ! declare -f wordpress_build > /dev/null ; then
    echo "The Contact Form 7 plugin builds on the WordPress plugin, which is not installed here:" ;
    echo "  bash core/scripts/plugins.sh --install wordpress" ;
    exit 1 ;
  fi

  # The site, by the WordPress plugin's builder: the container, WordPress, and with --install the site with the
  # workspace account as its administrator. Its --version is WordPress's; the accounts and the browser come after
  # Contact Form 7 is set up.
  VERSION="${WORDPRESS_VERSION:-${wordpress_version:-latest}}" ;
  ADD_USERS='no' ; LAUNCH='no' ;
  ( wordpress_build ) || exit 1 ;
  ADD_USERS="${add_users}" ; LAUNCH="${launch}" ;

  cd "${WORKSPACE_ROOT}/${doc_name}/${PROJECT_NAME}" || exit 1 ;
  # The address is the runtime's to say, now the project is configured: never a written ddev.site.
  base_url="$(contact_form_7_url)" ;
  # The claim: a file of the container tool's on DDEV, the x-webship block on another runtime.
  if [ "${runtime}" != 'ddev' ] ; then
    rt_claim contact-form-7 || { echo "The plugin's claim on the project could not be written." ; exit 1 ; } ;
  else
    contact_form_7_write_claim "${WORKSPACE_ROOT}/${doc_name}/${PROJECT_NAME}" || { echo "The plugin's claim on the project could not be written." ; exit 1 ; } ;
  fi

  if [ "${INSTALL}" != 'yes' ] ; then
    # No site yet: Contact Form 7 goes into the plugins, to activate once WordPress is installed.
    local zip="contact-form-7.latest-stable.zip" ;
    [ "${contact_form_7_version}" != 'latest' ] && zip="contact-form-7.${contact_form_7_version}.zip" ;
    ddev exec "curl -fsSL https://downloads.wordpress.org/plugin/${zip} -o /tmp/contact-form-7.zip && unzip -oq /tmp/contact-form-7.zip -d wp-content/plugins && rm -f /tmp/contact-form-7.zip" < /dev/null \
      || { echo "Contact Form 7 could not be downloaded." ; exit 1 ; } ;
    [ "${ADD_USERS}" == 'yes' ] && echo "--add-users needs --install: there is no site to add accounts to yet." ;
    [ "${SAMPLE_FORMS}" == 'yes' ] && echo "--sample-forms needs --install: there is no site to add the forms to yet." ;
    echo "${doc_name} ${PROJECT_NAME} is ready to install, with Contact Form 7 in its plugins.";
    echo "Go to ${base_url}";
    cd ${WORKSPACE_ROOT}/${doc_name};
    return 0 ;
  fi

  # Pretty addresses (the sample forms live at /contact/ and /event-registration/), then Contact Form 7: its activation
  # makes its first form.
  ddev wp rewrite structure '/%postname%/' < /dev/null > /dev/null ;
  ddev wp plugin install contact-form-7 $( [ "${contact_form_7_version}" != 'latest' ] && echo "--version=${contact_form_7_version}" ) --activate < /dev/null \
    || { echo "Contact Form 7 could not be installed." ; exit 1 ; } ;

  if [ "${ADD_USERS}" == 'yes' ] ; then
    set_contact_form_7_users ;
    add_contact_form_7_users ;
    cd ${WORKSPACE_ROOT}/${doc_name}/${PROJECT_NAME} || exit 1 ;
  fi

  if [ "${SAMPLE_FORMS}" == 'yes' ] ; then
    contact_form_7_form_site content || { echo "The sample forms could not be added." ; exit 1 ; } ;
  fi

  # The addresses of the new pages answer once the rules are written again.
  ddev wp rewrite flush < /dev/null > /dev/null 2>&1 ;
  echo "${doc_name} ${PROJECT_NAME} has been installed: WordPress $(ddev wp core version 2>/dev/null < /dev/null), Contact Form 7 $(ddev wp plugin get contact-form-7 --field=version 2>/dev/null < /dev/null).";
  if [ "${SAMPLE_FORMS}" == 'yes' ] ; then
    echo "Go to ${base_url}/event-registration/ and ${base_url}/contact/, and ${base_url}/wp-admin as ${account_name}";
  else
    echo "Go to ${base_url}, and ${base_url}/wp-admin as ${account_name}";
  fi
  [ "${runtime}" == 'ddev' ] && echo "The site's mail is at ${base_url}:8026";

  if [ "${LAUNCH}" == 'yes' ] ; then
    if [ "${SAMPLE_FORMS}" == 'yes' ] ; then ddev launch /event-registration/ ; else ddev launch ; fi
  fi

  cd ${WORKSPACE_ROOT}/${doc_name};
}

# Create the default accounts with WP-CLI, each with its role on the site and the name the site shows; an account that
# is already there keeps its password and gets its role and its name back. The list is loaded by the caller
# (set_contact_form_7_users): the core's add_users, the builder, the forms' tool, the testing setup.
function add_contact_form_7_users() {
  contact_form_7_enter_project || return 1 ;
  local user user_name user_mail user_password user_role user_fullname ;
  for user in "${users[@]}" ; do
    user_name="user_${user}_name"; user_mail="user_${user}_mail";
    user_password="user_${user}_password"; user_role="user_${user}_role"; user_fullname="user_${user}_fullname";

    echo " ---------------------------------------------------------------- ";
    echo "      User name: ${!user_name}";
    echo "      User mail: ${!user_mail}";
    echo "  User password: ${!user_password}";
    echo "      User role: ${!user_role}";
    echo "   Display name: ${!user_fullname:-${!user_name}}";
    echo " ================================================================= ";

    if ddev wp user get "${!user_name}" --field=ID < /dev/null > /dev/null 2>&1 ; then
      echo "   ${!user_name} is already there." ;
      ddev wp user set-role "${!user_name}" "${!user_role}" < /dev/null > /dev/null ;
      ddev wp user update "${!user_name}" --display_name="${!user_fullname:-${!user_name}}" < /dev/null > /dev/null ;
    else
      ddev wp user create "${!user_name}" "${!user_mail}" --role="${!user_role}" --user_pass="${!user_password}" --display_name="${!user_fullname:-${!user_name}}" < /dev/null ;
    fi
  done
  cd ${WORKSPACE_ROOT}/${doc_name};
}
function add_contact-form-7_users() {
  add_contact_form_7_users ;
}

# Delete the default accounts. The sample forms and their pages are not theirs (the build writes them with no author,
# and the pages are the installer's), so they stay; --add-users brings the accounts back.
function cancel_contact_form_7_users() {
  contact_form_7_enter_project || return 1 ;
  local user user_name ;
  for user in "${users[@]}" ; do
    user_name="user_${user}_name";
    echo " ---------------------------------------------------------------- ";
    echo "      User name: ${!user_name}";
    echo " ================================================================= ";
    if ddev wp user get "${!user_name}" --field=ID < /dev/null > /dev/null 2>&1 ; then
      ddev wp user delete "${!user_name}" --yes < /dev/null ;
    else
      echo "   ${!user_name} is not there." ;
    fi
  done
  cd ${WORKSPACE_ROOT}/${doc_name};
}
# The core's cmd-tools-cancel-users.sh looks for cancel_<list>_users with the list's name as given (contact-form-7),
# while cmd-tools-add-users.sh turns its dashes into underscores (webship/workspace#1154): this name answers the first
# until the core does the same for both.
function cancel_contact-form-7_users() {
  cancel_contact_form_7_users ;
}

# What cmd-tools-contact-form-7-forms.sh does: the first of --add-users, --cancel-users, --sample-forms, --tidy that
# was asked for; with none of them, what the forms hold.
function contact_form_7_forms_tool() {
  trim_project_name ;
  contact_form_7_enter_project || exit 1 ;

  if ! ddev wp core is-installed < /dev/null > /dev/null 2>&1 ; then
    ddev start -y < /dev/null || exit 1 ;
  fi
  if ! ddev wp plugin is-active contact-form-7 < /dev/null > /dev/null 2>&1 ; then
    echo "${doc_name}/${PROJECT_NAME}: Contact Form 7 is not active on the site (is WordPress installed? bash cmd-tools-wordpress-cli.sh ${PROJECT_NAME})." ;
    exit 1 ;
  fi

  if [ "${ADD_USERS}" == 'yes' ] ; then
    set_contact_form_7_users ;
    add_contact_form_7_users ;
  elif [ "${CANCEL_USERS}" == 'yes' ] ; then
    set_contact_form_7_users ;
    cancel_contact_form_7_users ;
  elif [ "${SAMPLE_FORMS}" == 'yes' ] ; then
    contact_form_7_form_site content || exit 1 ;
    ddev wp rewrite flush < /dev/null > /dev/null 2>&1 ;
  elif [ "${TIDY}" == 'yes' ] ; then
    contact_form_7_form_site reset || exit 1 ;
    echo "The forms are back as the sample forms left them." ;
  else
    echo "${doc_name}/${PROJECT_NAME}: Contact Form 7 $(ddev wp plugin get contact-form-7 --field=version 2>/dev/null < /dev/null) on WordPress $(ddev wp core version 2>/dev/null < /dev/null), at $(ddev wp option get siteurl 2>/dev/null < /dev/null)" ;
    echo "" ;
    contact_form_7_form_site status || exit 1 ;
  fi
  cd ${WORKSPACE_ROOT}/${doc_name};
}

# The step pack in the testing stack of a site of forms. The core's testing_configure calls this in the project folder
# once webship-js is scaffolded and before the dependencies are installed; for a project without Contact Form 7 it
# changes nothing.
#
# The forms' pack extends the WordPress pack, and both go in the same profile: the WordPress plugin's hook runs first
# (its pack, its users registry, its first feature), whichever order the core calls the hooks in; then this one adds its
# pack to package.json and its step definitions to cucumber.js, the tags that keep its assertions that must fail out of
# a normal run, the forms' handles in the users registry (with the addresses the mail steps read and the names the site
# shows), and a first feature for the forms when the project has none. The mail catcher's address and the account that
# puts back what a scenario changed are the pack's defaults (port 8026 of the site, and "admin"). Every part is skipped
# when it is already there, so a second run adds what the first missed and never resets a suite.
function testing_configure_contact_form_7() {
  local project_path="$1";
  contact_form_7_is_project "${project_path}" || return 0 ;
  if [ ! -f "${project_path}/cucumber.js" ] || [ ! -f "${project_path}/package.json" ] ; then
    echo "  Contact Form 7: cucumber.js is not here yet — run the testing setup again once webship-js is scaffolded." ;
    return 1 ;
  fi

  if declare -f testing_configure_wordpress > /dev/null ; then
    testing_configure_wordpress "${project_path}" || return 1 ;
  fi

  echo "Adding the Contact Form 7 step pack (${CONTACT_FORM_7_STEPS_PACKAGE} ${CONTACT_FORM_7_STEPS_VERSION}).";
  set_contact_form_7_users ;
  local registry="" user user_name user_mail user_password user_fullname handle ;
  for user in "${users[@]}" ; do
    user_name="user_${user}_name"; user_mail="user_${user}_mail"; user_password="user_${user}_password"; user_fullname="user_${user}_fullname";
    # The WordPress pack's features call the administrator "admin".
    handle="${user}" ; [ "${user}" == 'administrator' ] && handle="admin" ;
    registry="${registry}${handle}|${!user_name}|${!user_password}|${!user_mail}|${!user_fullname}"$'\n' ;
  done

  python3 - "${project_path}" "${CONTACT_FORM_7_STEPS_PACKAGE}" "${CONTACT_FORM_7_STEPS_VERSION}" 'WP' "${registry}" <<'PYEOF' || return 1
import json, re, sys

project, pack, version, prefix, registry = sys.argv[1:6]

# package.json: the pack as a dev dependency, at the release line this plugin was proven on.
pkg_file = project + '/package.json'
pkg = json.load(open(pkg_file))
if pack not in pkg.get('dependencies', {}) and pack not in pkg.get('devDependencies', {}):
    pkg.setdefault('devDependencies', {})[pack] = version
    open(pkg_file, 'w').write(json.dumps(pkg, indent=2) + '\n')
    print('  package.json: %s %s' % (pack, version))

cucumber_file = project + '/cucumber.js'
src = open(cucumber_file).read()
before = src

# The pack's step definitions, after webship-js's own (and the WordPress pack's, which it loads itself).
if ('node_modules/%s/' % pack) not in src:
    line = "'node_modules/%s/tests/step-definitions/**/*.js'," % pack
    anchor = re.search(r"^([ \t]*)'node_modules/@webship-js/wordpress-steps/tests/step-definitions/[^']*',.*$", src, re.M) \
        or re.search(r"^([ \t]*)'node_modules/webship-js/tests/step-definitions/[^']*',.*$", src, re.M)
    opening = re.search(r"^([ \t]*)require:[ \t]*\[[ \t]*$", src, re.M)
    if anchor:
        src = src[:anchor.end()] + '\n' + anchor.group(1) + line + src[anchor.end():]
    elif opening:
        src = src[:opening.end()] + '\n' + opening.group(1) + '  ' + line + src[opening.end():]
    else:
        sys.exit("  cucumber.js has no require list this can add to. Add this line to it:\n    " + line)
    print('  cucumber.js: the step definitions of %s' % pack)

# The pack's assertions that must fail are no part of a normal run.
if not re.search(r"^[ \t]*tags:", src, re.M):
    default = re.search(r"^([ \t]*)default:[ \t]*\{[ \t]*$", src, re.M)
    if default:
        pad = default.group(1) + '  '
        src = src[:default.end()] + '\n' + pad + "// Work in progress and the assertions that must fail (@must-fail) stay out of a normal run.\n" \
            + pad + "tags: process.env.CUCUMBER_TAGS || 'not @wip and not @must-fail'," + src[default.end():]
        print('  cucumber.js: the tags that keep the assertions that must fail out of a normal run')

world = re.search(r"^([ \t]*)worldParameters:[ \t]*\{[ \t]*$", src, re.M)
if not world:
    sys.exit("  cucumber.js has no worldParameters block to add the users registry to.")
pad = world.group(1) + '  '

rows = [r.split('|') for r in registry.splitlines() if r.strip()]
entry = lambda handle, login, password, mail, name: "%s: { username: process.env.%s_%s_USER || '%s', password: process.env.%s_%s_PASSWORD || '%s', email: '%s', name: '%s' }," % (
    handle, prefix, handle.upper(), login, prefix, handle.upper(), password, mail, name)
users = re.search(r"^([ \t]*)users:[ \t]*\{[ \t]*$", src, re.M)
if users:
    # The registry the WordPress plugin wrote: the forms' handles it does not have go in at its start, and a handle it
    # has without an address or a name (admin) gets the address and the name the site shows.
    missing = [r for r in rows if not re.search(r"^[ \t]*%s:[ \t]*\{" % re.escape(r[0]), src, re.M)]
    if missing:
        inner = users.group(1) + '  '
        src = src[:users.end()] + '\n' + '\n'.join(inner + entry(*r) for r in missing) + src[users.end():]
        print('  cucumber.js: the forms\' accounts in the users registry (%s)' % ', '.join(r[0] for r in missing))
    for handle, login, password, mail, name in rows:
        line = re.search(r"^([ \t]*%s:[ \t]*\{)([^\n]*)(\},?[ \t]*)$" % re.escape(handle), src, re.M)
        if line and 'email:' not in line.group(2):
            src = src[:line.start()] + line.group(1) + line.group(2).rstrip() + ", email: '%s' " % mail + line.group(3) + src[line.end():]
        line = re.search(r"^([ \t]*%s:[ \t]*\{)([^\n]*)(\},?[ \t]*)$" % re.escape(handle), src, re.M)
        if line and not re.search(r"(?<![A-Za-z_])name:", line.group(2)):
            src = src[:line.start()] + line.group(1) + line.group(2).rstrip() + ", name: '%s' " % name + line.group(3) + src[line.end():]
else:
    block = [
        pad + "// The users registry: a handle a scenario reads, mapped to an account of this site (the default",
        pad + "// accounts: cmd-tools-add-users.sh <project> contact-form-7). Override one with %s_<HANDLE>_USER and %s_<HANDLE>_PASSWORD." % (prefix, prefix),
        pad + "users: {",
    ] + [pad + '  ' + entry(*r) for r in rows] + [pad + "},"]
    src = src[:world.end()] + '\n' + '\n'.join(block) + src[world.end():]
    print('  cucumber.js: the users registry (%s)' % ', '.join(r[0] for r in rows))

if src != before:
    open(cucumber_file, 'w').write(src)
PYEOF

  # A first feature for the forms, when the project has none: the sample forms, their answers, the mail, the editor.
  local feature="${WORKSPACE_SCRIPTS}/plugins/contact-form-7/forms.feature" ;
  if [ -f "${feature}" ] && [ ! -f "${project_path}/tests/features/forms.feature" ] ; then
    mkdir -p "${project_path}/tests/features" && cp "${feature}" "${project_path}/tests/features/forms.feature" \
      && echo "  tests/features/forms.feature: a first feature for the forms" ;
  fi

  # The scenarios log in as the default accounts: make sure an installed site has them.
  if ddev wp core is-installed < /dev/null > /dev/null 2>&1 ; then
    ( add_contact_form_7_users > /dev/null ) && echo "  the default accounts of the forms are on the site (${users[*]})" ;
  fi
}
