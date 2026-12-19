Feature: The mail of a registration
  As an organiser of the event
  I want every registration by mail, and the visitor to get an answer
  So that nobody waits for a reply that never comes

  Scenario: A sent registration mails the administrator and answers the visitor
    Given I am an anonymous user
    And I am on "/event-registration/"
    When I enter "Visitor Test" in the "Your name" field
    And I enter "visitor@example.org" in the "Your email" field
    And I choose "Afternoon" in the "Session" field
    And I enter "Webship test mail" in the "Subject" field
    And I attach "notes.txt" to the "Attachment (optional)" field
    And I answer the quiz "What is 2 + 3?" with "5"
    And I tick the box "I agree"
    And I send the form
    Then the form should be sent
    And a mail "Webship test mail" should reach "admin"
    And the mail "Webship Events registration" should read "Session: Afternoon"
    And the mail "Webship Events registration" should reply to "visitor@example.org"
    And the mail "Webship Events registration" should carry the file "notes.txt"
    And a mail "Your registration" should reach "visitor@example.org"

  Scenario: A refused registration sends no mail
    Given I am an anonymous user
    And I am on "/event-registration/"
    When I tick the box "I agree"
    And I send the form
    Then the form should not be sent
    And no mail "Webship Events registration" should reach "administrator@example.com"
