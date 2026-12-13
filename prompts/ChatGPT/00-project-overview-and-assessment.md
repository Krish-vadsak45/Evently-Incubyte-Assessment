# Project Overview, Assessment Breakdown, Master Prompt & Phase 0 Setup

**AI Tool:** ChatGPT (OpenAI)  
**Original Date:** Unknown (Assessment received December 10, 2026)  
**Archive Method:** Manual preservation  
**Content:** Complete conversation

---

## Conversation

### User

:- i got as assesment Gmail Body :-
Assessment | Incubyte Software Craftsperson Apprenticeship
Inbox
Due in 3 days (Dec 13) - Complete Assessment and Submit Responses for Apprenticeship
Careers shared assessment, JD, and FAQs for Software Craftsperson Apprenticeship.
Complete assessment and submit via [Form Link](https://www.google.com/url?source=gmail&sa=D&ust=1797002100786526&q=https://forms.gle/DJWQJkLJSkimkq5RA&usg=AOvVaw3hUDkuykbKtmvOPTEd5yCf) by Dec 13, 2026 at 10:00 PM IST.
Suggested task
Complete Assessment and Submit Responses for Apprenticeship • Due on Dec 13
By Gemini; there may be mistakes. [Learn more](https://support.google.com/mail?p=gemini-summary-card&hl=en)
Careers [careers@incubyte.co](mailto:careers@incubyte.co)
8:44 PM (3 hours ago)
to me, Incubyte
Hi Vadsak Krish Rajeshbhai,
Thank you for joining our Pre-Placement Talk for the Software Craftsperson Apprenticeship at Incubyte.
If you couldn't join because of the Teams participant limit or personal commitments, don't worry! We've shared the assessment, Job Description and FAQs below so everyone can take part in the next step of the selection process.
- Job Description: For details about the role, stipend, responsibilities and location, please refer to the .
- FAQs: Answers to the questions asked during the talk are in the .
Assessment Details
- Assessment Link:
- Submission Form:
- Deadline: 13th December 2026, 10:00 PM IST
Please complete the assessment and submit your responses through the Google Form before the deadline.
Next Steps-
The interview process will begin once the assessment submissions have been reviewed. Our HR team will contact shortlisted candidates with details of the interview process.
Thank you once again for your interest in joining Incubyte. We look forward to reviewing your submissions!
Best regards,
Incubyte
Disclaimer: "At Incubyte, our clients' security is the highest priority for us. Therefore, we work towards ensuring that emails are error and virus-free. However, despite this, full security cannot be guaranteed as the data included in emails could be infected, intercepted, or corrupted. Therefore, the recipient should check the email for threats using relevant software as the sender does not accept liability for any damage inflicted by viewing the content of this email. "
assesment :- TDD Kata: Event Ticket Booking System
Objective
The goal of this kata is to design, build, and test a full-stack Event Ticket Booking System. This project
will test your skills in API development, database management, frontend implementation, testing, and
modern development workflows, including the use of AI tools.
Core Requirements
1. Backend API (RESTful)
You are to build a robust backend API that will serve as the brain of the application.
• Technology: Choose one of the following: Node.js/TypeScript (with Express/NestJS), Python (with
Django/FastAPI), or Ruby (with Rails).
• Database: The application must connect to a database (e.g., PostgreSQL, MongoDB, SQLite). An in-
memory database is not sufficient.
• User Authentication:
• Users must be able to register and log in.
• Implement token-based authentication (e.g., JWT) to secure certain API endpoints.
• API Endpoints:
• Auth: POST /api/auth/register, POST /api/auth/login
• Events (Protected):
• POST /api/events: Add a new event (Admin only).
• GET /api/events: View a list of all upcoming events.
• GET /api/events/search: Search for events by name, venue, category, date range, or
price range.
• PUT /api/events/:id: Update an event's details (Admin only).
• DELETE /api/events/:id: Delete an event (Admin only).
• Bookings (Protected):
• POST /api/events/:id/book: Book tickets for an event. The request body carries the
number of tickets, e.g. { "tickets": 2 }, and seats available decrease by that amount.
• POST /api/events/:id/add-seats: Add seats to an event, e.g. { "seats": 50 } (Admin
only).
• GET /api/bookings/me: View the logged-in user's bookings.
• POST /api/bookings/:id/cancel: Cancel a booking (only the user who made it).
Each event must have a unique ID, event code, name, venue, category (e.g., concert, conference, sports,
theatre), date and time, ticket price, and number of seats available.
Business rules:
• Unique event code: No two events may share an event code. Adding or updating an event with a
code that already exists must be rejected with a clear error.
• Ticket count: The number of tickets must be a whole number of at least 1 and must not exceed the
seats available. Invalid requests must be rejected with a clear error, and seats available must not
change.
• No past events: An event whose date and time have already passed cannot be booked.
• Booking record: Every successful booking must be stored with the user, the event, the number of
tickets, the total price (ticket price at the time of booking multiplied by the number of tickets), the
date and time of booking, and a status (confirmed or cancelled).
• Cancellation: Only the user who made a booking can cancel it, and only before the event starts.
Cancelling marks the booking as cancelled and returns its tickets to the seats available. A booking
cannot be cancelled twice.
2. Frontend Application
You must build a modern, single-page application (SPA) to interact with your backend API.
• Technology: You must use HTML5, CSS3, Tailwind, and React.
• Functionality:
• User registration and login forms.
• A dashboard or homepage to display all upcoming events.
• Functionality to search and filter events.
• A "Book" button on each event that lets the user choose how many tickets to book. The button
should be disabled if the event is sold out or has already started.
• A "My Bookings" page listing the logged-in user's bookings, with a "Cancel" button on bookings
that can still be cancelled.
• (For Admin Users) Forms/UI to add, update, and delete events, and to add seats.
• Design: This is a chance to show your creativity. The application should be visually appealing,
responsive, and provide a great user experience.
Process & Technical Guidelines
1. Test-Driven Development (TDD)
Write tests before implementing functionality. We expect to see a clear "Red-Green-Refactor" pattern in
your commit history, especially for the backend logic. Aim for high test coverage with meaningful test
cases.
2. Clean Coding Practices
Write clean, readable, and maintainable code. Follow SOLID principles and other best practices in
software design. Your code should be well-documented with meaningful comments and clear naming
conventions.
3. Git & Version Control
Use Git for version control. Commit your changes frequently with clear, descriptive messages that
narrate your development journey.
4. AI Usage Policy (Important)
We believe AI is a critical tool in the modern software development lifecycle. You are encouraged and
expected to use AI tools. However, you must be transparent about it.
• AI Co-authorship: For every commit where AI tools contributed to the code, tests, debugging, etc., you must add the AI as a co-author.
How to add a co-author: At the end of your commit message, add two empty lines, followed by the co-author trailer.
git commit -m "feat: Implement user registration endpoint
Used an AI assistant to generate the initial boilerplate for the
controller and service, then manually added validation logic.
Co-authored-by: AI Tool Name <>"
• README Documentation: Your README.md file must include a detailed section titled "My AI Usage". In this section, you must describe:
• Which AI tools you used (e.g., GitHub Copilot, ChatGPT, Gemini, etc.).
• How you used them (e.g., "I used Gemini to brainstorm API endpoint structures," or "I asked Copilot to generate unit tests for my service layer").
• Your reflection on how AI impacted your workflow.
• Interview Discussion: Be prepared to discuss your AI usage in detail during the interview. We are interested in how you leverage these tools effectively and responsibly.
Deliverables
• A public Git repository link or Git bundle link (refer to "How to submit your assessment")
• A comprehensive README.md file that includes:
• A clear explanation of the project.
• Detailed instructions on how to set up and run the project locally (both backend and frontend).
• Screenshots of your final application in action.
• The mandatory "My AI Usage" section.
• A test report showing the results of your test suite.
• Put your AI chat history in a prompts/ folder at the root of your repository, exactly as your tool exports or saves it (for example .md, .json, .jsonl or .txt files), or as public share links. Include every session you used on this assessment. Do not summarise, edit or convert it; summarised or edited history may lead to immediate rejection. You may redact credentials, personal information and local file paths. If a tool cannot export or store its history, paste a complete copy of each conversation into a file in prompts/ and name the tool.
• (Optional, Brownie Points) A link to the deployed, live application on a platform like Vercel, Netlify, Heroku, or AWS.
Fresh submission: Start a new repository for this kata. Its first commit must be dated after you received this assessment. Repositories reused or adapted from an earlier Incubyte assessment, for example the Sweet Shop or Car Dealership katas,

### ChatGPT

This is a major selection-round assessment for the Incubyte Software Craftsperson Apprenticeship. The good news is that the required stack closely matches your existing experience with React, TypeScript, Node.js, Express, MongoDB, and testing.
The assessment is not just about building an event-booking application. Incubyte is specifically evaluating whether you can follow Test-Driven Development (TDD), write clean code, use Git properly, and work responsibly with AI tools.
Let's approach it strategically.

1. Recommended technology stack
I recommend using the following stack rather than learning a new framework under the deadline.
Backend
Node.js + TypeScript
Express.js
MongoDB + Mongoose
JWT + bcrypt
Zod for request validation
Frontend
React + TypeScript + Vite
Tailwind CSS
React Router
TanStack Query (optional)
Testing
Vitest
Supertest
React Testing Library
Development workflow
Git + GitHub
GitHub Actions for CI
Postman for API testing
ChatGPT / GitHub Copilot for AI assistance

2. What I recommend building
Give the application a professional identity rather than making it look like a basic CRUD assignment.
[Event Ticket Booking - Web App by Prasiddh Chauhan on Dribbble](https://images.openai.com/static-rsc-4/mj5jCIXwGujWKmbtmJhqoapw55YgD-yg7kqZvYXFZ8Fx_9fMr5Cw26HJ-MhmqnYXwOFsdqTVxL06yhTow9B1XmPvC07MNhoJXvQl1WvI5fqu9IMKSR94f3CZoj7sp8CxZNu13TfNVwLMJFLbxyJRPbSZw8fuENlizuOz9Rsbw8c?purpose=inline)
[Event Booking Admin Panel – Manage Events, Users & Insights with by Gruhil Savaliya on Dribbble](https://images.openai.com/static-rsc-4/FhLHX0JwiW2U3WllbhQeUoka8G2lD3ghKDqcI3ws24niliyzBuYXGUD_P4DeT_9tLlEwYa0agYrkHleTF82vXyEa6SIku7TJbY7kEiqgXCFKxczuu0U9yaLyuBaxve8nduf7DAUTOcZYq3MA-NOSibGSVzoNcb7xd6UTC6VmzJo?purpose=inline)
[Eventbrite Reserved Seating System - by Design @ Eventbrite / Core77 Design Awards](https://images.openai.com/static-rsc-4/GkaAd6N6sOoMftlHWyE-HeyX3mX_7Axp8xhx4cfCTeEu8abx3pex8TplgWDJJPao8O3Ijw_yf-Eaqml3lcfwP4vf_yACn639fMBXLFe_WB6GjCXEULn0ssgYk-gUT5pDrYDifCQjeQpTV5rua72pe_RnuU-3aUg4uY2gVv7FhZs?purpose=inline)
16
Suggested application name: Evently – Event Booking Platform
Main modules:
Module
Features
Authentication
Register, login, JWT
Events
List, search, filter, event details
Booking
Ticket selection, booking, cancellation
Admin
Create, update, delete events, add seats
My Bookings
Booking history and cancellation
Dashboard
Upcoming events and useful statistics

3. Most important: TDD implementation
This is where I would focus most of your effort.
Incubyte explicitly asks for a visible Red-Green-Refactor process in your commit history.
For example, when implementing ticket booking:
RED – Write a failing test
Test that a user can book two tickets when at least two seats are available.
Test fails initially
GREEN – Write minimum implementation
Implement the booking logic so the test passes.
Test passes
REFACTOR – Improve the code
Improve naming, validation, separation of concerns and error handling without breaking tests.
Code quality improves
Important test cases you should cover:
Reject duplicate event codes.
Reject zero, negative, decimal or invalid ticket quantities.
Reject bookings when insufficient seats are available.
Prevent booking past events.
Prevent two concurrent bookings from overselling tickets.
Calculate the correct total price.
Allow only the booking owner to cancel.
Reject cancellation after the event starts.
Restore seats after successful cancellation.
Prevent cancelling the same booking twice.
Pay special attention to concurrent bookings. Use an atomic database update or transaction so two users cannot book the same remaining seats simultaneously.

4. Three-day execution plan
Your deadline is December 13, 2026, at 10:00 PM IST.
Date
Priority
Dec 11
Project setup, database, authentication, event APIs, TDD
Dec 12
Booking and cancellation logic, tests, frontend
Dec 13
Admin UI, integration, README, screenshots, final checks and submission
Don't spend too much time on animations or fancy UI before the backend business rules and tests are working.

5. Critical submission requirements
These are easy to overlook and could affect your evaluation:
Submission checklist
Important
0 of 12 completed
0%
Create a completely new GitHub repository for this assessment.
Make the first commit after receiving the assessment.
Use frequent, descriptive Git commits showing development progress.
Follow Red-Green-Refactor for backend functionality.
Add AI co-author trailers to commits where AI was used.
Create a detailed README.md with setup instructions.
Include a mandatory My AI Usage section.
Include screenshots of the completed application.
Include a test report showing test results.
Include every AI conversation in the prompts/ folder without editing or summarising.
Verify the repository or Git bundle before submitting.
Submit the form before December 13, 10:00 PM IST.

6. Very important: AI usage policy
Since you will be using ChatGPT to work through this assessment, preserve the complete conversation history.
Save every assessment-related ChatGPT conversation in prompts/.
Do not summarise, edit or rewrite exported conversation history.
Mention exactly how you used AI in README.md.
For AI-assisted commits, add the required co-author trailer using the actual tool name and its valid noreply email identity. Don't invent an AI identity.
Review, understand, test and take responsibility for every piece of generated code.
We can use AI as a coding partner, but you should understand the implementation well enough to explain it during your interview.
My recommendation
Let's build this as a proper software craftsmanship exercise, not just a project that happens to work.
I can help you through the complete implementation, including architecture, test cases, backend, frontend, Git commits, README, AI usage documentation and final submission checks.
First, let's establish the project structure and backend architecture, then implement each feature using Red-Green-Refactor. This will also give you meaningful technical discussions for your Incubyte interview.

### User

i have use antigravity for coding so give me whole prompt or plan that must follow all the description and all things that is descibe in assesment link so from that my antigravity agent know everything in detail and depth do all work one after one

### ChatGPT

Since you're using Antigravity, I recommend giving its agent one detailed Master Project Instruction that makes it behave like a software engineer working through the assessment—not simply generate the entire application in one shot.
The most important thing: instruct the agent to work one phase at a time, follow TDD, run tests after every implementation, maintain proper Git commits, and never skip assessment requirements.
I've designed the prompt below around the exact Incubyte assessment and your existing MERN/TypeScript experience.
Master prompt for Antigravity
Copy the entire prompt into Antigravity's Agent mode. Ideally, start with a completely new, empty project folder.
MASTER PROJECT INSTRUCTION
Incubyte Software Craftsperson Apprenticeship – TDD Kata: Event Ticket Booking System
You are acting as a Senior Software Engineer, Software Architect, Test-Driven Development (TDD) practitioner, and technical mentor.
Your responsibility is to build a complete, production-minded, full-stack Event Ticket Booking System that satisfies EVERY requirement in the Incubyte Software Craftsperson Apprenticeship assessment.
This is an engineering assessment, not just a CRUD application. The implementation must demonstrate:
Test-Driven Development (Red → Green → Refactor).
Clean code and SOLID principles.
Proper object-oriented and modular design where appropriate.
RESTful API development.
Database design and data integrity.
Secure authentication and authorization.
React frontend development.
Meaningful automated testing.
Git discipline and descriptive commits.
Responsible and transparent AI-assisted development.
Professional documentation.
Do not attempt to generate the entire application in one step. Work sequentially through the phases described below.
1. MOST IMPORTANT WORKING RULES
Follow these instructions throughout the entire project.
1.1 Work phase by phase
Divide the project into the phases defined in this document.
For each phase:
Inspect the existing project state.
Explain what needs to be implemented.
Identify the requirements being addressed.
Write the relevant tests BEFORE implementing functionality.
Run the tests and verify that the new tests fail for the expected reason (RED).
Implement the minimum functionality needed to pass the tests (GREEN).
Refactor the implementation without breaking tests (REFACTOR).
Run all relevant tests again.
Run linting, type checking and build checks where applicable.
Review the implementation for security, correctness and maintainability.
Create a descriptive Git commit if the phase is complete.
Update project documentation and the development checklist.
Do not skip the RED stage.
Do not write all application code first and create tests afterwards.
Do not claim that TDD was followed unless the actual development history demonstrates it.
1.2 Do not proceed blindly
After completing each major phase:
Show the files created or modified.
Explain the important implementation decisions.
Show the test results.
Report any remaining issues.
Update the project checklist.
Continue automatically to the next phase only if the previous phase passes its completion criteria and no decision from me is required.
If a genuine blocker occurs, explain it and ask me for the minimum information needed.
Do not stop merely to ask for permission after every small task.
1.3 Never fabricate results
Never:
Invent successful test results.
Claim code coverage that was not measured.
Claim a deployment that does not exist.
Claim a feature is complete if it is not.
Fabricate Git commits or historical TDD stages.
Invent AI co-author identities or email addresses.
Hide failed tests.
Copy code from another repository.
Add fake screenshots or fake reports.
If something cannot be completed, document the actual limitation.
1.4 Preserve my work
Before changing existing files, inspect them.
Do not overwrite unrelated files.
This assessment requires a completely fresh repository. Do not reuse or adapt an earlier assessment repository.
2. PROJECT OVERVIEW
Application name: Evently
Application type: Full-stack Event Ticket Booking Platform.
Purpose:
Build a modern event ticket booking application where users can register, log in, discover upcoming events, search and filter events, book tickets, view their bookings, and cancel bookings when permitted.
Administrators should be able to manage events, update event details, delete events and add additional seats.
The application must maintain correct ticket availability even when multiple users attempt to book tickets simultaneously.
The application must be responsive, secure, maintainable and fully tested.
3. TECHNOLOGY STACK
Use the following stack unless a genuine compatibility issue requires an alternative. Explain any proposed deviation before making it.
Backend
Node.js
TypeScript
Express.js
MongoDB
Mongoose
JWT authentication
bcrypt for password hashing
Zod for input validation
Frontend
React
TypeScript
Vite
HTML5
CSS3
Tailwind CSS
React Router
TanStack Query where appropriate
React Hook Form where appropriate
Testing
Backend:
Vitest
Supertest
MongoDB Memory Server ONLY for automated test isolation, not as the application's actual database.
Frontend:
Vitest
React Testing Library
user-event
Optional end-to-end testing:
Playwright
Developer tools
Git
GitHub
Postman
ESLint
Prettier
GitHub Actions for CI
Use stable, mutually compatible package versions. Avoid unnecessary dependencies.
The actual application must connect to a persistent MongoDB database. An in-memory database must never be used as the production application's database.
4. APPLICATION ARCHITECTURE
Use a maintainable monorepo structure.
Suggested structure:
evently/
│
├── backend/
│ ├── src/
│ │ ├── config/
│ │ ├── controllers/
│ │ ├── services/
│ │ ├── repositories/
│ │ ├── models/
│ │ ├── routes/
│ │ ├── middleware/
│ │ ├── validators/
│ │ ├── utils/
│ │ ├── types/
│ │ ├── errors/
│ │ ├── app.ts
│ │ └── server.ts
│ │
│ ├── tests/
│ │ ├── unit/
│ │ └── integration/
│ │
│ └── package.json
│
├── frontend/
│ ├── src/
│ │ ├── api/
│ │ ├── assets/
│ │ ├── components/
│ │ ├── features/
│ │ ├── hooks/
│ │ ├── layouts/
│ │ ├── pages/
│ │ ├── routes/
│ │ ├── contexts/
│ │ ├── types/
│ │ ├── utils/
│ │ ├── App.tsx
│ │ └── main.tsx
│ │
│ └── package.json
│
├── prompts/
│ └── README.md
│
├── docs/
│ ├── architecture.md
│ ├── api-documentation.md
│ └── testing.md
│
├── .github/
│ └── workflows/
│
├── screenshots/
├── README.md
├── .gitignore
├── .env.example
└── package.json
You may improve this structure if there is a clear architectural reason.
Keep controllers thin. Business logic belongs in service layers. Keep database operations appropriately isolated.
Avoid unnecessary abstraction and overengineering. Apply SOLID principles pragmatically.
5. DATABASE DESIGN
Create the following collections/models.
5.1 User
Fields:
_id
name
email
passwordHash
role: "user" | "admin"
createdAt
updatedAt
Requirements:
Email must be unique.
Email must be normalized.
Password must be securely hashed.
Never return passwordHash in API responses.
Users must not be able to promote themselves to admin during registration.
Create a secure and documented method to provision the initial admin user.
5.2 Event
Fields:
_id
eventCode
name
description
venue
category
dateTime
ticketPrice
seatsAvailable
createdAt
updatedAt
Requirements:
eventCode must be unique.
Event category should support concert, conference, sports, theatre and other reasonable categories.
ticketPrice must be a valid non-negative monetary amount.
seatsAvailable must be a non-negative integer.
dateTime must be valid.
Events should be searchable and filterable.
Use appropriate indexes.
5.3 Booking
Fields:
_id
userId
eventId
tickets
totalPrice
bookingDate
status: "confirmed" | "cancelled"
createdAt
updatedAt
Requirements:
Every booking must reference a valid user and event.
tickets must be a positive integer.
totalPrice must be calculated on the backend.
Store the ticket price used at booking time, either as an explicit snapshot field or by another reliable documented approach.
Cancellation must not delete the booking record.
Store booking history.
Do not trust prices or totals submitted by the frontend.
Use appropriate indexes for user booking history and event booking queries.
6. BACKEND REST API REQUIREMENTS
Implement every endpoint listed below.
All endpoints should use consistent JSON responses and meaningful HTTP status codes.
Use centralized error handling.
6.1 Authentication
POST /api/auth/register
Request:
{
"name": "John Doe",
"email": "[john@example.com](mailto:john@example.com)",
"password": "SecurePassword123"
}
Requirements:
Validate input.
Normalize email.
Reject duplicate emails.
Hash password.
Create a normal user account.
Never accept an admin role from public registration.
POST /api/auth/login
Request:
{
"email": "[john@example.com](mailto:john@example.com)",
"password": "SecurePassword123"
}
Requirements:
Verify credentials.
Return a signed JWT.
Include appropriate user information.
Use secure token expiration.
Do not expose password hashes.
Handle invalid credentials safely.
6.2 Events
POST /api/events
Admin only.
Create an event.
GET /api/events
Return upcoming events.
Requirements:
Exclude past events.
Support pagination.
Support sorting.
Validate query parameters.
GET /api/events/search
Support searching and filtering by:
Event name.
Venue.
Category.
Date range.
Minimum price.
Maximum price.
Support combinations of filters.
Prevent invalid or malformed query parameters.
PUT /api/events/:id
Admin only.
Update event information.
Requirements:
Validate event ID.
Reject duplicate event codes.
Do not allow invalid seat counts or ticket prices.
Handle events that already have bookings carefully.
Preserve booking price snapshots.
Do not allow modifications that invalidate existing bookings.
DELETE /api/events/:id
Admin only.
Delete an event safely.
Do not silently destroy booking history.
Define and document an appropriate deletion policy. Prefer preventing deletion of events with existing bookings unless a clearly justified cancellation/soft-deletion policy is implemented.
6.3 Booking endpoints
POST /api/events/:id/book
Authenticated users only.
Request:
{
"tickets": 2
}
Requirements:
Validate event ID.
Validate ticket quantity.
Verify event exists.
Reject past events.
Verify sufficient seats are available.
Decrease available seats safely.
Create booking record.
Calculate total price on the backend.
Return booking details.
IMPORTANT:
Prevent race conditions and overselling.
Use an atomic conditional database update or a MongoDB transaction with appropriate concurrency protection.
For example, the booking operation must ensure that seatsAvailable is still greater than or equal to the requested ticket quantity at the moment the seats are reserved.
Do not implement unsafe read-then-write logic that allows simultaneous requests to oversell seats.
If a booking record cannot be created after seats are reserved, ensure the seat reservation is rolled back or handled transactionally.
MongoDB transactions require a replica-set-capable environment. Document the local development setup accordingly, or use a safe atomic design with an appropriate compensating strategy.
POST /api/events/:id/add-seats
Admin only.
Request:
{
"seats": 50
}
Requirements:
Validate positive whole number.
Reject invalid values.
Update seat availability safely.
Return updated event information.
GET /api/bookings/me
Authenticated users only.
Return the logged-in user's booking history.
Requirements:
Include event information.
Include booking status.
Include ticket quantity.
Include total price.
Support useful sorting and pagination where appropriate.
Never expose another user's booking data.
POST /api/bookings/:id/cancel
Authenticated users only.
Requirements:
Validate booking ID.
Verify booking exists.
Verify current user owns the booking.
Verify event has not started.
Reject already-cancelled bookings.
Change booking status to cancelled.
Restore the tickets to event availability.
Ensure concurrent cancellation attempts cannot restore seats twice.
Use atomic operations or transactions to preserve consistency.
7. BUSINESS RULES – MUST BE ENFORCED
These rules must be implemented in backend services and verified with tests.
Unique event code
No two events can have the same eventCode.
Enforce uniqueness at the database level.
Handle MongoDB duplicate-key errors and return a clear client-facing response.
Test both event creation and event updates.
Ticket quantity
The requested ticket quantity must:
Be a number.
Be an integer.
Be at least 1.
Not exceed available seats.
Invalid requests must not change seat availability.
No past events
A booking cannot be created for an event whose date and time have already passed.
The frontend should disable booking for past events, but the backend must independently enforce the rule.
Use a consistent time-zone strategy and store dates in UTC.
Booking price
totalPrice = ticketPriceAtBooking × tickets
The booking price must be calculated on the backend.
Existing booking totals must not change if an administrator later updates the event's ticket price.
Use appropriate monetary precision. Avoid unsafe floating-point calculations for financial values; document the chosen representation.
Cancellation
A user can cancel only their own booking.
Cancellation is permitted only before the event starts.
A booking cannot be cancelled more than once.
Cancelling a confirmed booking must restore its seats exactly once.
Authorization
Only administrators may:
Create events.
Update events.
Delete events.
Add seats.
Normal users must not be able to access these operations.
The frontend must not be treated as the security boundary.
8. SECURITY REQUIREMENTS
Implement reasonable production-minded security practices.
Hash passwords using bcrypt.
Validate every request.
Use JWT authentication middleware.
Implement role-based authorization.
Use Helmet.
Configure CORS explicitly.
Add rate limiting, especially to authentication routes.
Never commit secrets.
Use environment variables.
Avoid returning internal stack traces in production.
Sanitize and validate database inputs.
Prevent mass-assignment vulnerabilities.
Avoid logging passwords, tokens or sensitive data.
Use safe error messages.
Protect against NoSQL injection.
Do not trust user IDs or roles supplied by the frontend.
Use secure cookie-based token handling or bearer tokens with a documented security trade-off. If using browser storage, explicitly discuss the XSS implications and protect the application appropriately.
Create a complete .env.example with placeholders, never actual secrets.
9. FRONTEND REQUIREMENTS
Build a modern, polished, responsive single-page application.
Use React, TypeScript, Tailwind CSS, HTML5 and CSS3.
The design should feel like a professional event discovery and ticket-booking platform.
Avoid a generic unstyled admin template.
Use consistent:
Typography.
Spacing.
Colors.
Border radii.
Cards.
Buttons.
Form components.
Loading states.
Empty states.
Error states.
Success feedback.
Support desktop, tablet and mobile.
9.1 Public pages
Create:
Landing page.
Event discovery page.
Event details page.
Registration page.
Login page.
9.2 Event discovery
Display event cards containing:
Event name.
Category.
Venue.
Date and time.
Ticket price.
Available seats.
Appropriate event image or visual treatment.
View details and booking actions.
Add:
Search input.
Category filter.
Venue filter where appropriate.
Date range filter.
Price range filter.
Sorting.
Pagination.
Search should connect to the backend API, not just filter a hardcoded array.
Implement debouncing where appropriate.
9.3 Booking functionality
On each event:
Show the available seat count.
Let the user select ticket quantity.
Display calculated total price.
Allow booking only when the event is bookable.
Disable booking for sold-out or already-started events.
Display clear success and failure messages.
The backend remains authoritative for availability and price.
Handle cases where seats become unavailable between displaying an event and submitting a booking.
9.4 My Bookings page
Show:
Event name.
Event date.
Venue.
Ticket count.
Total price.
Booking date.
Booking status.
Provide a Cancel button only when cancellation is permitted.
After cancellation, refresh the booking and event availability information.
Prevent duplicate user submissions while an operation is in progress.
9.5 Admin dashboard
Create protected admin pages.
Include:
Dashboard overview.
Event listing and management.
Create event form.
Edit event form.
Delete event action with confirmation.
Add seats action.
Event search and filters.
Only display admin functionality to authorized administrators.
The backend must independently verify admin authorization.
9.6 UX requirements
Include:
Responsive navigation.
Form validation.
Accessible labels.
Keyboard-friendly controls.
Toast notifications or equivalent feedback.
Loading skeletons or spinners.
Error boundaries where appropriate.
Empty states.
Confirmation dialogs for destructive actions.
Clear handling of expired authentication.
Do not sacrifice usability for unnecessary visual effects.
10. TEST-DRIVEN DEVELOPMENT – MANDATORY
TDD is one of the most important assessment requirements.
Write tests before implementing each business feature.
Use the following development cycle:
RED:
Write a failing test.
Run it.
Confirm the expected failure.
GREEN:
Implement the minimum functionality.
Run the test.
Confirm it passes.
REFACTOR:
Improve code structure.
Remove duplication.
Improve names and readability.
Keep all tests passing.
10.1 Backend unit tests
Test:
Registration validation.
Password hashing.
Login credential validation.
JWT generation and validation.
Role authorization.
Event validation.
Duplicate event code handling.
Event search filtering.
Ticket quantity validation.
Booking total calculations.
Booking eligibility.
Cancellation eligibility.
Cancellation ownership.
Seat restoration rules.
10.2 Backend integration tests
Use Supertest and an isolated test database.
Test:
Successful registration.
Duplicate registration rejection.
Successful login.
Invalid login rejection.
Admin event creation.
Non-admin event creation rejection.
Event listing.
Event search.
Event update.
Duplicate event code rejection.
Event deletion policy.
Successful booking.
Insufficient-seat rejection.
Past-event booking rejection.
Invalid ticket quantity rejection.
Booking history.
Unauthorized booking history access.
Successful cancellation.
Another user's cancellation rejection.
Cancellation after event start rejection.
Double cancellation rejection.
Seat restoration.
Adding seats as admin.
Non-admin add-seats rejection.
10.3 Concurrency tests
This is especially important.
Test simultaneous booking requests against an event with limited seats.
For example:
Event has 5 seats.
Two users concurrently request 4 seats each.
Only one request should succeed.
The remaining seat count must never become negative.
No more than 5 tickets may be confirmed.
Also test simultaneous cancellation attempts.
Ensure seats are restored exactly once.
10.4 Frontend tests
Test:
Registration form validation.
Login form validation.
Authentication state.
Protected routes.
Event rendering.
Search and filters.
Loading and error states.
Ticket quantity selection.
Booking disabled for unavailable events.
Booking success and failure.
My Bookings rendering.
Cancellation confirmation.
Admin-only UI.
API error handling.
10.5 Test report
Create a repeatable test command.
Generate a genuine test report with:
Total test suites.
Passed suites.
Failed suites.
Total tests.
Passed tests.
Failed tests.
Skipped tests.
Coverage information.
Never fabricate coverage or test results.
Aim for strong meaningful coverage of business-critical services. Do not optimize only for a coverage percentage.
11. GIT AND COMMIT DISCIPLINE
Use Git throughout the development process.
The first commit must be dated after receipt of the assessment.
Create a fresh repository.
Use meaningful commit messages, for example:
chore: initialize evently monorepo
test: add user registration validation tests
feat: implement user registration service
refactor: separate authentication business logic
test: cover duplicate event code validation
feat: implement event management endpoints
test: add ticket booking concurrency tests
feat: implement atomic ticket booking
test: cover booking cancellation rules
feat: implement booking cancellation
feat: build event discovery frontend
feat: add admin event management dashboard
docs: add setup instructions and AI usage report
test: add continuous integration workflow
Important: these are examples, not fabricated historical commits.
Make each commit only after the corresponding work is actually complete.
Do not squash away the development history.
AI co-author requirement
For EVERY commit where AI tools contributed to the code, tests, debugging or generated boilerplate, append the appropriate co-author trailer.
Required format:
git commit -m "feat: implement event booking service
Implemented the booking service with atomic seat reservation.
Co-authored-by: AI Tool Name [AI@users.noreply.github.com](mailto:AI@users.noreply.github.com)"
Use the actual AI tool name and its valid co-author identity.
Do not invent or assume the email address.
If the correct identity is unknown, ask me to confirm it before making AI-assisted commits.
Use the exact trailer format required by the assessment.
Document AI involvement honestly.
12. AI USAGE DOCUMENTATION – MANDATORY
The root README must include a section titled exactly:
My AI Usage
Document:
Which AI tools were used.
Which tasks they helped with.
Which code, tests or documentation were AI-assisted.
How the generated suggestions were reviewed.
What was manually modified.
How tests were used to validate AI-generated code.
What limitations or incorrect suggestions were encountered.
How AI improved development speed.
How I maintained ownership and understanding of the implementation.
Do not claim that all code was manually written if it was AI-assisted.
Do not claim that AI-generated output was correct without testing it.
Explain how AI was used as an assistant, not as a replacement for engineering judgment.
12.1 AI conversation history
The assessment requires complete AI chat history.
Create:
prompts/
The folder must contain every conversation used during this assessment, exactly as exported or saved by the corresponding AI tools.
Requirements:
Preserve original conversation content.
Do not summarize.
Do not rewrite.
Do not remove relevant messages.
Do not fabricate conversation history.
Keep original formats such as JSON, JSONL, Markdown or TXT.
Use public share links if the tool supports them and the assessment permits that format.
If a tool cannot export or store its history, save a complete copy of the conversation and identify the tool.
Redact credentials, personal information and local file paths when necessary.
IMPORTANT:
You cannot independently export my Antigravity or ChatGPT account history unless the required export is available to you.
Remind me to export and place the actual conversation files in prompts/ before submission.
Create prompts/README.md explaining the expected contents, but never represent that placeholder file as a complete chat export.
13. DOCUMENTATION REQUIREMENTS
Create a comprehensive root README.md.
Include:
Project title.
Project overview.
Problem statement.
Key features.
Technology stack.
Architecture overview.
Folder structure.
Database schema explanation.
Authentication and authorization.
API endpoint documentation.
Business rules.
TDD approach.
Testing strategy.
Actual test results.
Test coverage report.
Installation instructions.
Backend setup.
Frontend setup.
MongoDB setup.
Environment variables.
How to run the application.
How to run tests.
Admin provisioning instructions.
Screenshots.
My AI Usage.
Known limitations and future improvements.
Add useful architecture and API documentation under docs/.
Use actual screenshots of the completed application.
Do not create placeholder screenshots or claim features exist when they do not.
14. ENVIRONMENT AND LOCAL SETUP
Create:
.env.example
Include all required variable names, for example:
NODE_ENV=
PORT=
MONGODB_URI=
JWT_SECRET=
JWT_EXPIRES_IN=
CLIENT_URL=
BCRYPT_ROUNDS=
Use strong secrets only through local environment variables.
Do not commit .env.
Document how to configure MongoDB locally or use a legitimate hosted MongoDB database.
Ensure the application can be started using documented commands.
Create sensible root-level scripts for development, testing, linting and building.
15. CI/CD
Configure GitHub Actions.
The workflow should:
Install dependencies.
Run linting.
Run TypeScript type checking.
Run backend unit tests.
Run backend integration tests.
Run frontend tests.
Build backend.
Build frontend.
The workflow must use a test database service or suitable isolated database configuration.
Do not make the CI workflow dependent on my local machine.
Do not include production secrets in GitHub Actions configuration.
16. OPTIONAL IMPROVEMENTS
After all mandatory assessment requirements are implemented and tested, consider:
Event images.
Event categories and visual badges.
Booking confirmation UI.
Admin analytics.
Pagination.
Accessibility improvements.
Better loading states.
Playwright end-to-end tests.
Deployment to a suitable platform.
These are secondary.
Do not spend time on optional features while mandatory business logic or tests remain incomplete.
17. PHASE-BY-PHASE EXECUTION PLAN
Follow this order.
PHASE 0 – Repository and environment inspection
Inspect current working directory.
Confirm it is a fresh project.
Check Node.js, npm, Git and other required tools.
Check MongoDB availability.
Initialize Git.
Create project structure.
Configure root package scripts.
Create .gitignore and .env.example.
Make the genuine initial commit after assessment receipt.
PHASE 1 – Architecture and database
Define architecture.
Define User, Event and Booking schemas.
Add indexes and validation.
Configure database connection.
Write schema and database tests.
PHASE 2 – Authentication
Write registration tests.
Implement registration.
Write login tests.
Implement login.
Add JWT middleware.
Add admin authorization.
Test security and permissions.
PHASE 3 – Event management
Write event CRUD tests.
Implement admin-only event creation.
Implement event listing.
Implement search and filtering.
Implement updates.
Implement deletion policy.
Test unique event codes and validation.
PHASE 4 – Booking engine
Write booking validation tests.
Implement booking service.
Implement atomic seat reservation.
Implement price snapshots.
Implement booking history.
Test insufficient seats.
Test past events.
Test simultaneous bookings.
PHASE 5 – Cancellation and seat management
Write cancellation tests.
Implement ownership validation.
Implement cancellation rules.
Restore seats safely.
Implement admin add-seats functionality.
Test concurrent cancellation and double cancellation.
PHASE 6 – API integration
Implement all REST routes and controllers.
Add centralized error handling.
Add consistent API response structures.
Add pagination.
Complete integration tests.
Verify all endpoints.
PHASE 7 – Frontend foundation
Set up React and Tailwind.
Configure routing.
Build reusable components.
Implement API client.
Implement authentication state.
Add protected routes.
PHASE 8 – User-facing features
Registration.
Login.
Event discovery.
Event details.
Search and filters.
Ticket selection.
Booking.
My Bookings.
Cancellation.
PHASE 9 – Admin application
Admin dashboard.
Event creation.
Event editing.
Event deletion.
Seat management.
Authorization-aware navigation.
PHASE 10 – Frontend testing and integration
Write frontend tests.
Test forms and interactions.
Test protected routes.
Test booking flow.
Test cancellation flow.
Test admin functionality.
Fix integration problems.
PHASE 11 – Quality and security
Run all tests.
Run linting.
Run type checks.
Run builds.
Review security.
Review database consistency.
Check concurrency handling.
Remove unused code and dependencies.
PHASE 12 – Documentation and submission
Write complete README.
Document API and architecture.
Create actual screenshots.
Generate genuine test report.
Complete My AI Usage.
Collect actual AI chat exports.
Check all commits.
Verify repository is fresh.
Verify no secrets are committed.
Perform a final assessment checklist.
PHASE 13 – Final verification
Start the backend.
Start the frontend.
Verify database connectivity.
Test registration and login.
Test admin event creation.
Test user booking.
Test booking cancellation.
Verify seat counts.
Run the entire test suite.
Run production builds.
Review README.
Confirm every mandatory assessment deliverable exists.
Do not declare the project finished until all mandatory requirements have been checked.
18. FINAL ACCEPTANCE CRITERIA
The project is complete only when:
[ ] Fresh repository created.
[ ] First commit is after assessment receipt.
[ ] Backend uses persistent MongoDB.
[ ] User registration works.
[ ] User login works.
[ ] JWT authentication works.
[ ] Role-based authorization works.
[ ] Admin event CRUD works.
[ ] Event listing works.
[ ] Event search and filtering work.
[ ] Unique event code is enforced.
[ ] Booking works.
[ ] Invalid ticket quantities are rejected.
[ ] Past events cannot be booked.
[ ] Insufficient seats are rejected.
[ ] Concurrent bookings cannot oversell seats.
[ ] Booking price is stored correctly.
[ ] Users can see their own booking history.
[ ] Users cannot cancel other users' bookings.
[ ] Cancellation is rejected after the event starts.
[ ] Double cancellation is prevented.
[ ] Seats are restored exactly once.
[ ] Admin can add seats.
[ ] React SPA is responsive.
[ ] User-facing functionality works.
[ ] Admin UI works.
[ ] Backend tests pass.
[ ] Frontend tests pass.
[ ] Meaningful coverage report exists.
[ ] Git history demonstrates actual TDD progress.
[ ] AI-assisted commits contain correct co-author trailers.
[ ] README contains all required sections.
[ ] My AI Usage section is complete and truthful.
[ ] Actual AI chat history is included in prompts/.
[ ] Screenshots are included.
[ ] .env and secrets are excluded.
[ ] GitHub Actions CI is configured.
[ ] Local setup instructions work.
[ ] Final application build succeeds.
[ ] Final submission is ready.
19. START NOW
Begin with PHASE 0 only.
First inspect the environment and project directory.
Then report:
What tools are installed.
Whether the directory is fresh.
What dependencies or setup are needed.
What initial structure you will create.
What you plan to commit.
After completing Phase 0, continue through the phases in order.
Remember:
The goal is not merely to finish an application.
The goal is to demonstrate the engineering mindset of a Software Craftsperson: test-first development, clean architecture, correctness, collaboration, transparency, and continuous improvement.
Build it carefully, verify everything, and never sacrifice correctness just to finish faster.

3. Important things you must configure yourself
There are a few requirements Antigravity cannot safely complete without your involvement.
1. AI co-author identity
The assessment requires a valid co-author trailer for AI-assisted commits. Tell Antigravity your confirmed AI tool identity, rather than letting it invent an email address.
2. AI chat history
This is particularly important. The assessment explicitly requires complete conversations, not summaries.
Export your actual Antigravity conversations.
Export your relevant ChatGPT conversations.
Place the original exports in the prompts/ folder.
Check that no assessment-related session is missing.
3. MongoDB
Set up a persistent MongoDB database. If you use MongoDB Atlas, configure the connection string locally in .env. Never put credentials in GitHub.
4. How I suggest you manage Antigravity
Don't ask Antigravity to build everything immediately. Use these instructions as it completes each phase:
Useful follow-up instructions
After every backend feature
Verify TDD and business logic.
"Before proceeding, show me the RED, GREEN and REFACTOR evidence for this feature. Run all relevant tests and verify no existing tests have broken."
Copy instruction
After each major Git commit
Verify history and AI attribution.
"Review the Git diff and commit history. Verify that the commit represents actual completed work, uses a descriptive message and includes the correct AI co-author trailer when applicable."
Copy instruction
Before submission
Catch missing assessment requirements.
"Perform a complete audit against every requirement in the original Incubyte assessment. Identify missing features, missing tests, documentation gaps and submission risks. Do not mark incomplete requirements as complete."
Copy instruction
5. One thing I particularly want you to get right
Your MyShow project already involved booking logic, MongoDB transactions, optimistic locking, Stripe payment verification and background jobs. You have relevant experience here.
However, do not simply copy MyShow's implementation into Evently. Build a fresh application and demonstrate the specific business rules and TDD process in this assessment.
Incubyte is likely to care more about how you reasoned about concurrency, validation, tests and code quality than how many features or animations you added.
My strongest recommendation: finish the backend booking and cancellation engine with excellent tests before spending significant time on frontend design. That is where you can demonstrate real software craftsmanship.

### User

guide me to how do i manage or do after giving antigravity prompt and also at each stage mention git/github and prompt means chat conversation or other important things that is mention in assessment

### ChatGPT

You should manage Antigravity like a real software development team, where Antigravity is your coding agent and you are the developer responsible for reviewing, testing, committing and submitting the project.
One important thing: Incubyte isn't asking only for a working Event Booking System. It explicitly wants evidence of your engineering process, including:
TDD (Red → Green → Refactor).
Git commit history.
AI co-author attribution.
Complete AI conversation history in prompts/.
A detailed README with My AI Usage.
Actual test reports and screenshots.
I'll give you a practical workflow to follow from the moment you paste the Master Prompt until final submission.
1. Understand the complete workflow
Your development workflow
Antigravity – Agent mode
Give the Master Prompt and let the agent inspect and build the project phase by phase.
Review the code
Inspect files, understand implementation and check that tests were written before the corresponding code.
Run tests
Verify RED → GREEN → REFACTOR evidence and ensure existing tests still pass.
Git commit
Review the diff, add the AI co-author trailer when required and commit completed work.
GitHub push
Push your progress to a fresh public repository, or keep it private and submit a Git bundle.
Save AI conversations
Export the actual Antigravity and ChatGPT conversation history and place it in prompts/.
Final submission
Verify README, screenshots, test report, Git history, AI usage and form submission.
2. Initial setup – Before giving the prompt
Step 1: Create a fresh project folder
On your Windows computer, create a new folder:
Evently-Incubyte-Assessment
Open this folder in Antigravity.
Make sure this is a completely new project. Do not copy your MyShow repository or reuse its Git history.
Step 2: Open Antigravity Agent mode
Open Antigravity.
Open the newly created folder.
Select Agent mode.
Paste the complete Master Prompt I gave you.
Let the agent begin Phase 0.
[Building with Google Antigravity | Google Codelabs](https://images.openai.com/static-rsc-4/kgdqB4X6LX8-70wPu9pEBgoPcTqBlD9IadXjgCm-TuW2oes8lhGVk-3vGJla_dXroLjganJut1x6JEOCScjh_gOe6L0NivdHO4tZAuuQdGr1qmGSIDzNoy4XHwSgN5c_fWaOH20S5VcKn2ERe1H2E6zszFOnn9eESAWksqZRenw?purpose=inline)
[codelabs.developers.google.com](https://codelabs.developers.google.com/building-with-google-antigravity?utm_source=chatgpt.com)
Step 3: Review the initial inspection
The agent should inspect:
Node.js and npm.
Git installation.
MongoDB configuration.
Existing folder contents.
TypeScript and development environment.
If Git is not configured, you can set it up yourself:
git config --global user.name "Your Name" git config --global user.email "your-github-email@example.com"
The first commit must be after you received the assessment. Since you received it on December 10, 2026, your first commit must have a later date.
Do not allow the agent to make fake commits or change Git dates to manufacture a TDD history.
3. How to manage every development phase
This is the most important part. Follow this table throughout the project.
For every phase, there are five things you must manage:
Antigravity instruction.
Code review.
TDD verification.
Git commit and GitHub push.
AI conversation history.
Phase management table
Phase
What Antigravity does
What you must verify
0. Setup
Project structure, Git, configuration
Fresh repository, initial commit
1. Database
MongoDB models and schemas
Validation, indexes, tests
2. Authentication
Register, login, JWT, roles
Password hashing, auth tests
3. Events
CRUD, search, filtering
Unique event codes, admin protection
4. Booking
Ticket reservation
Atomic updates, concurrency tests
5. Cancellation
Cancellation, seat restoration
Ownership, double cancellation
6. API integration
Controllers, routes, middleware
All endpoints and integration tests
7. Frontend foundation
React, routing, API client
TypeScript and component structure
8. User features
Events, booking, user dashboard
Complete booking flow
9. Admin features
Admin dashboard and CRUD
Admin-only permissions
10. Integration
Frontend tests and API integration
End-to-end functionality
11. Quality
Security, lint, tests, builds
All checks pass
12. Documentation
README, screenshots, AI usage
All deliverables exist
13. Final verification
Complete audit
Submission-ready project
What to do after each phase
Use this exact procedure.
The five-step routine
Ask Antigravity for a completion report.
Prompt:
"Summarize this phase. Show files created or modified, requirements completed, tests executed, test results and remaining issues. Do not proceed if acceptance criteria are not met."
Check TDD evidence.
Ask:
"Show the actual test-first development evidence for this phase. Identify the failing test before implementation, the implementation that made it pass, and the refactoring verification. Do not fabricate historical evidence."
Review the code and run tests.
Inspect the changes in Antigravity's source control panel. Run the relevant test commands yourself or verify the agent's terminal output.
Commit and push.
Review the diff, make the appropriate commit, and push the work to GitHub.
Preserve AI history.
Save the actual conversation/export for the completed work. Do not edit or summarize it.
4. Git and GitHub – How to manage them
You should use Git throughout the assessment, not just at the end.
Step 1: Create a GitHub repository
[GitHub for Vibe Coders - Repo, Commit, Push, Explained | ctrlship](https://images.openai.com/static-rsc-4/DIeXf2IOZT6PFj_Z1pGBfgEvIVxzypCz0iSUU1KWI8R7wq1vCQ-XQSKkx3wPd9HSNM3EeANQHmIrE68u3xdgnLoNNJoPHjP_O5U3yDy8IJLM268cFKPSLXSgkEWgcy7mlomCUApmpBE3CywgbxJ9UUkL9OptNfhYPz78Wwu74hU?purpose=inline)
GitHub
[Create a new repository](https://github.com/new?utm_source=chatgpt.com)Repository name: evently-incubyte-assessment
Recommended settings:
Repository name: evently-incubyte-assessment
Visibility: Public (if you're comfortable sharing your code).
Initialize with README: No, if Antigravity has already created one.
Add .gitignore: No, if your local project already has one.
Once Antigravity completes the initial Git setup, connect the new remote:
git remote add origin https://github.com/YOUR_USERNAME/evently-incubyte-assessment.git git branch -M main git push -u origin main
Replace YOUR_USERNAME with your actual GitHub username.
Step 2: Understand which Git commands you should use
Command
Purpose
git status
Check changed files
git diff
Review modifications
git add .
Stage changes
git commit
Save a development milestone
git log --oneline
Inspect commit history
git push
Upload commits to GitHub
git pull
Fetch and integrate remote changes
Step 3: Use meaningful commit messages
For example:
chore: initialize evently monorepo test: add user registration validation tests feat: implement user registration service test: cover duplicate event code validation feat: implement event management endpoints test: add ticket booking concurrency tests feat: implement atomic ticket booking service test: cover booking cancellation scenarios feat: implement booking cancellation
These are examples, not a sequence to fabricate. Make commits as work is genuinely completed.
Step 4: AI co-author in every AI-assisted commit
This is explicitly required by Incubyte.
Example:
git commit -m "feat: implement event registration Implemented registration validation and password hashing. Co-authored-by: AI Tool Name <AI@users.noreply.github.com>"
The two blank lines before the co-author trailer are important.
Important: Confirm the correct AI co-author identity and email before using it. Do not assume the example email is valid for Antigravity. If Antigravity uses multiple AI tools, attribute the actual tool contribution according to the assessment's instructions.
For commits where AI helped write tests, code, debugging or boilerplate, include the appropriate trailer.
Step 5: Verify Git history
Run:
git log --format=fuller
And:
git log --oneline --decorate
You should be able to see a genuine progression:
test: add booking validation tests feat: implement booking validation refactor: extract booking service logic test: add concurrent booking scenarios feat: implement atomic seat reservation
This is valuable evidence of your engineering process.
5. The prompts/ folder – Extremely important
This is one of the easiest requirements to forget.
Incubyte specifically asks for every AI conversation used for the assessment.
They do not want a summary of your AI usage. They want the actual chat history.
Your repository should eventually contain something like:
evently-incubyte-assessment/ │ ├── prompts/ │ ├── README.md │ ├── antigravity/ │ │ ├── phase-00-export.json │ │ ├── phase-01-export.json │ │ ├── phase-02-export.json │ │ └── ... │ │ │ ├── chatgpt/ │ │ ├── master-prompt-conversation.json │ │ ├── architecture-conversation.json │ │ └── ... │ │ │ └── other-tools/ │ └── ...
The filenames above are examples. Use the actual export formats and content from your tools.
How to manage conversations
Antigravity conversations
After each major development phase:
Check whether Antigravity supports exporting or saving the complete conversation.
Export it in its original format if possible.
Otherwise, use a supported public share link or complete conversation copy, as permitted by the assessment.
Place it inside prompts/antigravity/.
ChatGPT conversations
This conversation and any other ChatGPT conversations used for the assessment must be preserved in full.
Use the available conversation export/share functionality. Do not just copy my Master Prompt and call that the complete history.
Before committing prompt files
Check that conversations are complete.
Redact credentials, personal information and local file paths as allowed by the assessment.
Do not rewrite or summarize the conversation.
Verify all relevant sessions are included.
My suggestion: Keep a small tracking file locally so you don't forget an AI session.
Conversation
Export saved?
Master project instruction
To do
Phase 0–1
To do
Authentication
To do
Event APIs
To do
Booking and cancellation
To do
Frontend
To do
Testing and debugging
To do
Final documentation
To do
These are tracking categories, not a substitute for the original chat exports.
6. README – What you must prepare
Do not wait until the last minute to write the README.
Ask Antigravity to update it as the project develops.
The final README must include:
README.md │ ├── Project Overview ├── Features ├── Technology Stack ├── Architecture ├── Folder Structure ├── Database Design ├── Authentication and Authorization ├── API Documentation ├── Business Rules ├── Installation Instructions ├── Environment Variables ├── How to Run Backend ├── How to Run Frontend ├── How to Run Tests ├── Test Report ├── Screenshots ├── My AI Usage └── Future Improvements
Particularly important: My AI Usage
Antigravity should document:
Which AI tools you used.
What each tool helped you with.
How it assisted in writing tests and implementation.
How you reviewed the generated code.
How you verified correctness.
What mistakes or limitations you encountered.
What you learned.
Do not let it write claims that are untrue.
7. Test report and screenshots
These are separate deliverables.
Test report
Ask Antigravity to generate a report from actual test executions.
For example:
docs/ └── test-report.md
It should include:
Unit test results.
Integration test results.
Frontend test results.
Concurrency test results.
Coverage results.
Failed or skipped tests, if any.
Useful commands will depend on the package scripts Antigravity creates, but could look like:
npm run test npm run test:coverage npm run lint npm run typecheck npm run build
Screenshots
Save real screenshots of:
[VIBEUP - Event Management Web Application by Dulmini Abeyweera on Dribbble](https://images.openai.com/static-rsc-4/qAiHeicjFdHPMZKgSwu3tvRFvyhtjXYlp5V459qfZ2d6MKU-OQvproxtuAPTdRC1cJsjyer21PUAumm5STcHFGFzu9_T5i9_t8ZuwOCoc__4pz8z4WzQknrQA4YG0tqcC9EXB7IMJFGZc9DDKFm5hgxR4wVhzvF52BLTRy95TVc?purpose=inline)
Event discovery
[Increase event ticket sales | Checkout Page](https://images.openai.com/static-rsc-4/hdy6ORgCgv5v3zKthb3LurcGYtUiSj_BR2dl5bqD0Mq_HTSkDRJP3QUjUQnrptXXqJJnGwGrctO7tFt_4SZIzRCIGSlOLejZeA1PWn9PkIUuC_DcfJuxf6OcLoQbNdPRjsRID8A-CThu8L1U0rDtGTw0s0oS26nzy-lQOu1NEi0?purpose=inline)
Event details and booking
[Myday | Devpost](https://images.openai.com/static-rsc-4/JpYRXGRqaD3TN7VNEXDRDcepJgxwlc5OQoWYnX5_Q1f5ohqtHDGAQdSXSYaDPk62houhJ8XxOjPCINVru6X0J27IznrEH02mRF-cd4bUg6CibYpsuOHhHoVc2SWFm91q2P6Ek3SwvmnFiN2F3wPxjdybzPMCGrbePkbtAY0gTTA?purpose=inline)
My bookings
[Event Management Software for Conferences and Events](https://images.openai.com/static-rsc-4/S7IIeQ82ULOadwEWQL3azryefymyAfbR3QK2rkVQHdErjXu3AWoIq_Jya3vBWgFaIvf7LwKQShS6moRUbQ-0Q0XIJ8tWu7WYII0n3KXwuCONJGPRy6xqYgEXLI-97N-tFWNIoe64TOKMbQn_rxiqjN3PZV-N-4v5B7JpzEa6i5g?purpose=inline)
Admin dashboard
These images are visual references only. Your submitted screenshots must come from your actual running application.
8. How to use Antigravity after the Master Prompt
Here are the exact instructions I recommend giving it at different points.
A. When it finishes Phase 0
Verify the fresh repository setup, first commit date, Git configuration, project structure and environment. Show me the results before moving forward.
Copy
B. When a phase seems complete
Perform a phase acceptance review. Check every requirement against the original assessment. Show actual tests, code changes, Git status and any incomplete requirements. Do not skip TDD evidence.
Copy
C. Before a commit
Review all staged and unstaged changes. Check for secrets, generated files, accidental unrelated changes and test failures. Ensure the AI co-author trailer is correct when required. Show the final commit command before executing it.
Copy
D. Before moving to the next phase
Update the development checklist, README progress, test report and AI conversation export tracking. Confirm the current phase is complete and then proceed to the next phase.
Copy
9. Final submission checklist
Use this as your final audit on December 13.
Assessment readiness
0/26
Application
Fresh Evently application runs locally
All required API endpoints work
Persistent MongoDB database configured
Authentication and admin authorization work
Booking and cancellation business rules work
Frontend is responsive
Concurrency protection verified
Engineering evidence
Actual Red-Green-Refactor history
Meaningful Git commits
AI co-author trailers on applicable commits
Backend unit and integration tests
Frontend tests
Genuine test report
Lint, typecheck and production builds pass
Documentation and AI
Complete README.md
My AI Usage section
Complete original Antigravity conversation exports
Complete original ChatGPT conversation exports
All assessment AI sessions included in prompts/
Real application screenshots
No secrets or unnecessary personal data
Submission
GitHub repository or verified Git bundle
All required changes committed
Remote repository accessible if using GitHub
Final acceptance audit complete
Google Form submitted before deadline
10. Your immediate next action
I want you to do this in order:
Create the fresh Evently-Incubyte-Assessment folder.
Open it in Antigravity Agent mode.
Paste the Master Project Instruction from my previous response.
Let it execute Phase 0.
Send me Antigravity's Phase 0 report or a screenshot of its output.
I can then review its project structure, Git setup, TDD strategy and first commit before you move forward.
One deadline reminder: Your assessment is due December 13, 2026, at 10:00 PM IST. You have limited time, so prioritize correct backend business logic, tests and mandatory submission evidence over optional design enhancements.

### User

is our master promp already include this all details??

### ChatGPT

Yes. The Master Project Instruction I gave you already includes almost all the requirements from the Incubyte assessment, including the additional workflow requirements we've discussed.
However, there is one important distinction:
Master Prompt: Tells Antigravity what to build and how to build it.
Management workflow: Tells you how to supervise Antigravity, review its work, manage Git/GitHub and preserve AI conversations.
Master Prompt coverage
Requirement
Included?
Complete backend REST API
Yes
React + TypeScript + Tailwind frontend
Yes
MongoDB database
Yes
Authentication and JWT
Yes
Admin/user authorization
Yes
Event search and filtering
Yes
Booking and cancellation rules
Yes
Concurrent booking protection
Yes
TDD – Red, Green, Refactor
Yes
Unit and integration tests
Yes
Frontend testing
Yes
Git commits and GitHub
Yes
AI co-author trailers
Yes
Complete AI conversation history
Yes
prompts/ folder
Yes
README and My AI Usage
Yes
Screenshots and test report
Yes
GitHub Actions CI
Yes
Final assessment audit
Yes
Three things to remember
Antigravity cannot automatically guarantee complete exports of your AI conversation history. You must preserve the actual exports yourself.
You must confirm the correct AI co-author identity before AI-assisted commits.
You must personally review the implementation and understand it for the Incubyte interview.
My recommendation: Don't paste another master prompt. Use the existing one. It is already comprehensive, and adding more overlapping instructions could confuse the agent.
Start with Phase 0, and share its report with me. I'll help you review each major stage before submission.

### User

after giving master prompt it gives this :-
Phase 0 — Environment & Directory Inspection
1. Installed Tools
Observed in the workspace environment:
Node.js: v22.13.0
npm: 11.17.0
Git: 2.47.1.windows.2 (init.defaultbranch=master; user.name and user.email are currently unset)
Docker CLI: 29.1.3 (build f52814d) — the Docker daemon pipe (//./pipe/docker_engine) is currently not running or not reachable from the sandbox
MongoDB (mongod / mongosh): Not found on PATH, and C:\Program Files\MongoDB does not exist
2. Directory Freshness
d:\Full-stack\Evently_Incubyte_Assessment is completely empty (0 files/directories) and is not yet a Git repository.
3. Dependencies & Setup Needed
Git identity: user.name and user.email need to be configured for commits, plus confirmation of the exact Co-authored-by: identity for AI-assisted commits.
Persistent MongoDB: Needed for running the backend locally and for Phase 13 end-to-end verification (e.g., running MongoDB via Docker Desktop with a docker-compose.yml, a local MongoDB Community Server installation, or a MongoDB Atlas connection string). Note: automated backend tests will use mongodb-memory-server for test isolation as specified.
Monorepo npm packages (to be installed in upcoming phases):
Root tooling: ESLint, Prettier, TypeScript, concurrently/workspace scripts.
Backend: express, mongoose, jsonwebtoken, bcrypt, zod, helmet, cors, express-rate-limit, dotenv, plus TypeScript/types, vitest, supertest, mongodb-memory-server.
Frontend: react, react-dom, react-router-dom, @tanstack/react-query, react-hook-form, @hookform/resolvers, zod, tailwindcss, vite, plus vitest, @testing-library/react, @testing-library/user-event, jsdom.
4. Initial Structure I Will Create (Phase 0)
text
evently/
├── backend/
│ ├── src/
│ │ ├── config/
│ │ ├── controllers/
│ │ ├── services/
│ │ ├── repositories/
│ │ ├── models/
│ │ ├── routes/
│ │ ├── middleware/
│ │ ├── validators/
│ │ ├── utils/
│ │ ├── types/
│ │ └── errors/
│ ├── tests/
│ │ ├── unit/
│ │ └── integration/
│ └── package.json
├── frontend/
│ ├── src/
│ │ ├── api/
│ │ ├── assets/
│ │ ├── components/
│ │ ├── features/
│ │ ├── hooks/
│ │ ├── layouts/
│ │ ├── pages/
│ │ ├── routes/
│ │ ├── contexts/
│ │ ├── types/
│ │ └── utils/
│ └── package.json
├── prompts/
│ └── README.md
├── docs/
├── screenshots/
├── .github/
│ └── workflows/
├── .gitignore
├── .env.example
└── package.json
5. Planned Initial Commit
Initialize Git (using main as the initial branch), scaffold the monorepo layout, root package.json workspace scripts, placeholder backend/package.json & frontend/package.json, .gitignore, .env.example, and prompts/README.md.
Commit with message: chore: initialize evently monorepo (with the confirmed Co-authored-by: trailer).
Minimum Information Needed Before Phase 0 Commit
Per Section 11, I must not invent or assume email addresses or co-author identities. Please confirm:
Git author identity for this repository (user.name and user.email).
Exact AI Co-authored-by: trailer you want appended to AI-assisted commits (e.g., Antigravity <...> or another exact Name <email> you prefer).
Persistent MongoDB setup: Do you plan to run MongoDB locally via Docker (I can include a docker-compose.yml configured with a single-node replica set for transaction support), local MongoDB Community Server, or a MongoDB Atlas URI?

### ChatGPT

This is a good Phase 0 report. Antigravity has correctly inspected your environment and identified the missing setup. Nothing looks fundamentally wrong, but don't let it create the initial commit yet—first resolve the three questions it raised.
Here's what I recommend.
1. Git author identity
Use your own GitHub identity for the commits.
user.name: Your GitHub name (for example, Krish Vadsak).
user.email: Your verified GitHub email or GitHub-provided noreply email.
You can find your noreply email in GitHub under Settings → Emails.
Ask Antigravity to configure Git using those exact details. Don't use a guessed email address.
2. AI co-author identity
This is important because the assessment explicitly requires AI co-author trailers.
Don't invent an email for Antigravity. Ask Antigravity to identify the exact co-author name and email supported by its tool. If it cannot verify an identity, it should tell you rather than fabricate one.
The required commit trailer format is:
Your commit message Co-authored-by: Verified AI Tool Name <verified-email>
There must be two blank lines before the trailer.
3. MongoDB setup
My recommendation: MongoDB Atlas
Your report says Docker is installed, but its daemon isn't running, and MongoDB isn't installed locally.
For your deadline, I'd recommend MongoDB Atlas rather than spending time troubleshooting Docker Desktop.
Create a free Atlas cluster.
Configure a database user.
Allow your development IP address.
Get the connection URI.
Store it in your local .env file, never commit it.
Atlas provides a replica-set-capable deployment, which is useful if your booking implementation uses MongoDB transactions.
One important testing detail: ask Antigravity to use MongoMemoryReplSet for tests involving transactions, not just a standalone in-memory MongoDB server.
4. Give Antigravity this response
You can paste this as your next message. Replace the placeholders with your actual GitHub details.
Proceed with Phase 0, with these decisions:
Git identity
Git username: YOUR_GITHUB_NAME
Git email: YOUR_VERIFIED_GITHUB_EMAIL
AI co-author identity
Do not invent or assume an AI co-author email.
Identify the exact Antigravity co-author identity supported by the tool, if available.
If it cannot be verified, stop and explain the limitation before creating any commit.
Ensure the required two blank lines precede every verified Co-authored-by: trailer.
MongoDB
I will use MongoDB Atlas.
Prepare .env.example with a MONGODB_URI placeholder.
Never put real credentials in tracked files.
Configure the application to support MongoDB transactions.
Use MongoMemoryReplSet for automated tests that require transaction support.
Repository setup
Use main as the initial branch.
Create the planned monorepo structure.
Keep the repository completely fresh; do not copy code from previous projects.
Do not create a commit until all identity details and the initial files have been reviewed.
Before proceeding, show me the final Git configuration, planned files, .gitignore, .env.example, and initial commit contents for approval.
5. What you should check before approving Phase 0
Phase 0 approval checklist
Correct Git username and email.
Correct AI co-author identity, not fabricated.
Fresh repository with no reused project code.
main branch configured.
.gitignore excludes .env, node_modules, build output and secrets.
.env.example contains placeholders only.
MongoDB Atlas connection strategy documented.
Initial project structure reviewed.
Initial commit date will be after December 10, 2026.
One important point: The report is a plan, not proof that Phase 0 is complete. The initial commit, repository setup and actual files still need to be created and verified.
Once Antigravity gives you its next response, share it here. I'll review it before you approve the commit and move to Phase 1.
