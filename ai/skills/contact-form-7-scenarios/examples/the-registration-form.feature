Feature: The event registration form
  As a visitor of the site
  I want to fill in the registration form and be told at once what is wrong
  So that my registration reaches the organisers

  Background:
    Given I am an anonymous user
    And I am on "/event-registration/"

  Scenario: The form shows its fields and cannot be sent before the agreement
    Then the form should show the fields "Your name", "Your email", "Phone", "Website" in this order
    And the "Session" field should offer "Morning", "Afternoon", "Evening"
    And I should not be able to send the form
    When I tick the box "I agree"
    Then I should be able to send the form

  Scenario: An empty form is refused, and each required field says why
    When I tick the box "I agree"
    And I send the form
    Then the form should not be sent
    And the form should say "One or more fields have an error. Please check and try again."
    And the "Your name" field should show the error "Please fill out this field."
    And the "What is 2 + 3?" field should show the error "The answer to the quiz is incorrect."

  Scenario: A complete form is sent and cleared
    When I enter "Visitor Test" in the "Your name" field
    And I enter "visitor@example.org" in the "Your email" field
    And I choose "Morning" in the "Session" field
    And I tick "Testing" in the "Topics" field
    And I enter "Webship test registration" in the "Subject" field
    And I answer the quiz "What is 2 + 3?" with "5"
    And I tick the box "I agree"
    And I send the form
    Then the form should be sent
    And the form should say "Thank you for your message. It has been sent."
    And the form should be cleared
