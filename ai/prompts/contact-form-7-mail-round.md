Write and run the webship-js scenario of a form and its mail on a WordPress site with Contact Form 7.

The launch command below is for Claude Code, the default; the text between the triple quotes can be given to another AI CLI as it is.

```
claude --permission-mode bypassPermissions """
Write the scenario of a form of this site and the mail it sends, and run it
# ~/workspace/<folder>/<site> · https://<site>.ddev.site/<page>/ · its mail at https://<site>.ddev.site:8026 · container-based (DDEV by default)
# the phrases are in the contact-form-7-scenarios skill; the contact-form-7-tester agent is the one to hand this work over to
# look at the form first: in the Playwright MCP browser, in a tab of your own, fill it in and send it by hand once before writing its scenario
# a feature to write or a run to read: the book Automated Functional Testing Recipes first (its README.md, then the matching chapter), from .claude/automated-functional-testing-recipes/ in the project, ~/.claude/automated-functional-testing-recipes/ or https://github.com/webship/webship-js-ai-agent/tree/2.0.x/automated-functional-testing-recipes

The round: a visitor opens the form on <page>, sends it <empty|with one wrong field|complete>,
reads the answer and the error under each field, then sends it complete;
the mail reaches <the address of its "To">, reads what was sent, replies to the visitor, carries the file if one was attached,
and the second mail, if the form has one, reaches the visitor.

Read the installed steps first:
grep -hE '^(Given|When|Then)\(' node_modules/@webship-js/contact-form-7-steps/tests/step-definitions/*.steps.js

Write one feature in tests/features/<name>.feature, from phrases that exist.
Log in, if at all, by the handle of the users registry (admin, editor, author):
no password in the feature, no account created by a scenario, no platform name in a step phrase.
Name a mail by words of its subject only that mail has.

Then, from the sites folder (cd ..):
bash cmd-tools-testing.sh <site> --dry-run --path tests/features/<name>.feature
bash cmd-tools-testing.sh <site> --run --path tests/features/<name>.feature

A failing scenario is a result: tell me what the site did, do not loosen the scenario.
When you are done: the scenario, the result of the run, and any step you could not find in the packs
"""
```
