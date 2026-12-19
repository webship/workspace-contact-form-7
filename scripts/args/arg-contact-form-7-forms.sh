#!/usr/bin/env bash

argparse "$@" <<ARGEOF || exit 1
parser.add_argument('PROJECT_NAME',
                    help='The name of the project: a site of this folder that has Contact Form 7.')
parser.add_argument('-a', '--add-users',
                    action='store_true',
                    default=False,
                    help='Add the default accounts, one per role the forms know: administrator, editor and author. An account that is there keeps its password and gets its role and its name back.')
parser.add_argument('-c', '--cancel-users',
                    action='store_true',
                    default=False,
                    help='Delete the default accounts; the sample forms and their pages stay, and --add-users brings the accounts back.')
parser.add_argument('-s', '--sample-forms',
                    action='store_true',
                    default=False,
                    help='Add the forms the test scenarios name, and the pages that show them; a form of that title that is there gets its fields, mails and messages back.')
parser.add_argument('-t', '--tidy',
                    action='store_true',
                    default=False,
                    help='Take away what a stopped test run left (the forms named "Webship test …"), and give the sample forms their fields, mails and messages back.')
ARGEOF
