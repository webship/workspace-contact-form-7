Feature: Building a form
  As an editor of the site
  I want to build a form and put it on a page
  So that visitors can reach us without a developer

  Scenario: An editor builds a form, and a visitor sends it
    Given I am a logged in user with the "editor" user
    When I start a new form "Webship test callback"
    And I add a required "tel" field named "your-phone" to the form
    And I set the "To" of the mail to "administrator@example.com"
    And I set the "Subject" of the mail to "Call back [your-name]"
    And I save the form
    Then the form should have no configuration errors
    And the editor should show the shortcode of the form
    When I put the form "Webship test callback" on a new page "Webship test callback page"
    And I enter "Visitor Test" in the "Your name" field
    And I enter "visitor@example.org" in the "Your email" field
    And I enter "Webship test callback" in the "Subject" field
    And I enter "+1 555 0100" in the "your-phone" field
    And I send the form
    Then the form should be sent
    And a mail "Call back Visitor Test" should reach "administrator@example.com"
