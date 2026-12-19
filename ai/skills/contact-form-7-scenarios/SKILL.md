---
name: contact-form-7-scenarios
description: Write and run webship-js scenarios for a WordPress site with Contact Form 7 of the Webship Workspace with the Contact Form 7 step pack (`@webship-js/contact-form-7-steps`, which brings the WordPress step pack along) — the phrases by area (the form a visitor fills in, its answer and field errors, the mail it sends, the form editor, the list of forms), the accounts by handle, the traps found on a real site, and three example features. Use when asked to "write a scenario for the contact form", "test the mail of <site>", or "which step checks a field error".
argument-hint: '<site> [what to cover]'
---

# contact-form-7-scenarios

Scenarios for a WordPress site with Contact Form 7 of a Webship Workspace (`~/workspace`, container-based, DDEV by
default), written from the steps of [`@webship-js/contact-form-7-steps`](https://github.com/webship/contact-form-7-steps),
of the WordPress step pack it brings along and of [webship-js](https://github.com/webship/webship-js) itself, and run in
the site's container by the workspace's own command. It comes with the Contact Form 7 plugin
(`@webship.co/workspace-contact-form-7`), like the builder (`cmd-contact-form-7-project.sh`), the forms' tool
(`cmd-tools-contact-form-7-forms.sh`) and the agents `contact-form-7-site-builder` and `contact-form-7-tester`.

## Where everything is

| What | Where |
| --- | --- |
| The site | `~/workspace/<folder>/<site>`, its forms at `https://<site>.ddev.site/event-registration/` and `/contact/`, its mail at `https://<site>.ddev.site:8026` (`<folder>` is a sites folder: `dev`, `test`, `sandboxes`, `demos`) |
| The suite's configuration | `<site>/cucumber.js`: the step definitions it loads, the users registry (`worldParameters.users`, with each account's `email` and `name`) |
| The features | `<site>/tests/features/*.feature` (`forms.feature` and `site.feature` are the first ones the setup wrote) |
| The forms' steps | `<site>/node_modules/@webship-js/contact-form-7-steps/tests/step-definitions/*.steps.js` |
| The files a step attaches | `<site>/tests/fixtures/`, else the pack's own (`notes.txt`, `notes.pdf`, `notes.csv`) |
| webship-js's steps | `<site>/node_modules/webship-js/tests/step-definitions/*.js` |
| The reports | `<site>/tests/reports/` |

## The order of work

1. **Make sure the testing stack is there.** From the sites folder:
   ```bash
   cd ~/workspace/<folder>
   bash cmd-tools-testing.sh <site>
   ```
   It adds webship-js, both step packs (in one profile: the forms' pack extends the WordPress one), the users registry
   with the handles of the forms' accounts, `tests/features/site.feature` and `tests/features/forms.feature`, and makes
   sure the default accounts are on the site. It is safe to run again.
2. **Read the installed steps before writing a phrase.** They are the source of truth:
   ```bash
   cd ~/workspace/<folder>/<site>
   grep -hE "^(Given|When|Then)\(" node_modules/@webship-js/contact-form-7-steps/tests/step-definitions/*.steps.js
   ```
3. **Look at the page first** (the Playwright MCP browser, a tab of your own) when the scenario is about a form you
   have not seen: fill it in and send it once by hand.
4. **Write the feature** in `<site>/tests/features/`, from phrases that exist (the lists below).
5. **Match every step without a browser**, then run the feature, then the suite:
   ```bash
   cd ~/workspace/<folder>
   bash cmd-tools-testing.sh <site> --dry-run --path tests/features/<name>.feature
   bash cmd-tools-testing.sh <site> --run --path tests/features/<name>.feature
   bash cmd-tools-testing.sh <site> --run
   ```

## Accounts: a handle, never a password

`admin` (the site's administrator; the sample forms mail `administrator@example.com`), `editor` (adds, edits, copies
and deletes forms), `author` (reads the list, changes nothing). A scenario logs in with `Given I am a logged in user
with the "editor" user`, or stays a visitor with `Given I am an anonymous user`. A mail step takes an address or a
handle (`"admin"` is the administrator's address).

## The phrases, by area

One example of each step of the pack; the WordPress pack adds the login, the administration screens (`Given I am on
the "Contact Forms" admin screen`) and the notices (`Then I should see a success notice "Contact form saved."`).

### form (12)

- `When I enter "Visitor Test" in the "Your name" field`
- `When I choose "Evening" in the "Session" field`
- `When I tick "Building" in the "Topics" field`
- `When I tick the box "I agree that the organisers keep my details for this event."`
- `When I answer the quiz "What is 2 + 3?" with "5"`
- `When I attach "notes.txt" to the "Attachment (optional)" field`
- `When I send the form`
- `Then the form should show the fields "Your name", "Your email", "Subject"`
- `Then the "Your name" field should be required`
- `Then the "Session" field should offer "Morning", "Afternoon", "Evening"`
- `Then I should not be able to send the form`
- `Then the form should be cleared`

### answer (5)

- `Then the form should be sent`
- `Then the form should say "Thank you for your message. It has been sent."`
- `Then the form should announce "Thank you for your message. It has been sent."`
- `Then the "Your email" field should show the error "Please enter an email address."`
- `Then the form should show 5 field errors`

### mail (4)

- `Then a mail "registration" should reach "administrator@example.com"`
- `Then the mail "registration" should read "Session: Evening"`
- `Then the mail "registration" should come from "noreply@example.org"`
- `Then the mail "registration" should carry the file "notes.txt"`

### editor (18)

- `When I start a new form "Webship test form"`
- `When I open the form "Contact form 1"`
- `When I add a "text" field named "your-company" to the form`
- `When I write the form template:`
- `Then the form template should have the field "your-company"`
- `When I open the "Mail" tab of the form`
- `When I set the "To" of the mail to "[_site_admin_email]"`
- `When I turn on the second mail`
- `Then the "To" of the mail should be "[_site_admin_email]"`
- `When I set the message "Sender's message was sent successfully" to "Thanks, we will call you back."`
- `Then the message "Sender's message was sent successfully" should be "Thank you for your message. It has been sent."`
- `When I save the form`
- `Then the form should have no configuration errors`
- `Then the "To" of the mail should show the configuration error "Invalid mailbox syntax is used."`
- `Then the editor should show the shortcode of the form`
- `When I copy the form`
- `Then I should not be able to edit the form`
- `When I put the form "Webship test form" on a new page "Webship test page"`

### list (6)

- `Then the list of forms should include "Contact form 1"`
- `Then the form "Webship test form" should be marked with configuration errors`
- `When I search the forms for "registration"`
- `When I copy the form "Contact form 1" from the list`
- `When I delete the forms "Webship test form" from the list`
- `Then the list of forms should offer to add a form`

## The traps found on a real site

- **A field is named by the words around its whole control.** "Phone" is the label of a field and of a radio button
  of the registration form: `the "Phone" field` is the field, `I choose "Phone" in the "How should we contact you?"
  field` the radio button.
- **The send button is disabled until a box of agreement is ticked.** `I should not be able to send the form` says so;
  tick it with `I tick the box "I agree"` before `I send the form`.
- **A refused form clears its quiz.** Answer the quiz again before a second send.
- **One form a page.** The steps work with the first form on the page.
- **The mail of the scenario only.** A mail step reads the mail that came after the scenario started; name it by words
  of its subject that no other mail of the scenario has ("Webship Events registration" and "Your registration" are the
  two mails of one send).
- **What a scenario makes is named "Webship test …"** and is deleted when it ends; a form of the site opened in the
  editor gets its fields, mails and messages back.

## Examples

Three whole features that pass on a fresh site with the sample forms:

- [`examples/the-registration-form.feature`](examples/the-registration-form.feature): the fields, a refused form and its
  errors, a sent form.
- [`examples/the-mail.feature`](examples/the-mail.feature): the two mails of a registration, and none for a refused one.
- [`examples/building-a-form.feature`](examples/building-a-form.feature): an editor builds a form, puts it on a page, and a
  visitor sends it.

## The book

For any automated functional testing in this work (a Gherkin feature, a step definition, choosing a
step, a test run and its failures), read the book *Automated Functional Testing Recipes* first.

- **Where.** Use the first that exists: `.claude/automated-functional-testing-recipes/` in the project,
  `~/.claude/automated-functional-testing-recipes/` (installed by webship/webship-js-ai-agent,
  webship/webship-js-skills or webship/ai-agents), or
  https://github.com/webship/webship-js-ai-agent/tree/2.0.x/automated-functional-testing-recipes
- **How.** Its `README.md` first, then the chapter that matches the task (one file per chapter,
  named by its subject), not the single complete file.
- **Which wins.** The installed webship-js package and the step pack are the source of truth for
  step phrasing. When they differ from the book, follow them and say so.
- **For Contact Form 7.** Start with `ch06-form-testing-recipes.md` (the fields, the send and the field errors),
  `ch07-waiting-dynamic-content.md` (the answer of a form written by script after the send) and
  `ch21-when-tests-go-bad.md` (flaky, brittle and slow scenarios).
