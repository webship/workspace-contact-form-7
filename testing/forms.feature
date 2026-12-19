Feature: The forms answer, send their mail, and their accounts are in them
  As the owner of the site
  I want the sample forms, their mail and each default account to work
  So that a build that came out broken is caught before anything else is tested

  # Placed by the workspace's testing setup as a starting point: it is yours to change.
  # The accounts are the default ones (cmd-tools-contact-form-7-forms.sh --add-users); a scenario logs in by a handle of
  # the users registry in cucumber.js, so no password is written here. It passes on a site built with --install
  # --add-users --sample-forms.

  @critical
  Scenario: A visitor is told what is missing in the registration form
    Given I am an anonymous user
    And I am on "/event-registration/"
    Then the form should show the fields "Your name", "Your email", "Session", "Topics"
    When I tick the box "I agree"
    And I send the form
    Then the form should not be sent
    And the "Your name" field should show the error "Please fill out this field."

  Scenario: A visitor sends the contact form, and the administrator gets its mail
    Given I am an anonymous user
    And I am on "/contact/"
    When I enter "Visitor Test" in the "Your name" field
    And I enter "visitor@example.org" in the "Your email" field
    And I enter "Webship site check" in the "Subject" field
    And I send the form
    Then the form should be sent
    And a mail "Webship site check" should reach "administrator@example.com"

  Scenario: The editor edits the forms
    Given I am a logged in user with the "editor" user
    When I open the form "Webship event registration"
    Then I should be able to edit the form

  Scenario: The author reads the forms and changes none
    Given I am a logged in user with the "author" user
    And I am on the "Contact Forms" admin screen
    Then the list of forms should include "Contact form 1"
    And the list of forms should not offer to add a form
