# CampusLoop - CodeAlpha Task 2

CampusLoop is a private, student-focused social network designed to facilitate campus discussions, academic help, event announcements, and opportunities. This project was built as Task 2 for the CodeAlpha Full Stack Development Internship.

## 🚀 Features

*   **Secure Authentication:** User registration and login with encrypted passwords (bcrypt) and session management.
*   **Professional UI:** Modern, clean, and responsive interface inspired by top-tier professional networks.
*   **Dynamic Posts:** Create posts with categories (Discussion, Study, Event, Opportunity) and special badges (Help Needed, Anonymous).
*   **Live Search:** Real-time filtering of posts by content, category, or author without page reloads.
*   **Interactive Engagement:** 
    *   Like/Unlike posts with dynamic UI updates.
    *   Comment on posts with WhatsApp-style chat bubbles.
    *   Follow/Unfollow system for users.
*   **Smart Trends:** Clickable trending hashtags that automatically trigger the live search.
*   **Post Management:** Users can safely delete their own posts.

## 💻 Tech Stack

*   **Frontend:** HTML5, CSS3 (Modern Flexbox/Grid), Vanilla JavaScript
*   **Backend:** Node.js, Express.js
*   **Database:** SQLite (using `better-sqlite3`)
*   **Security:** `bcryptjs` (hashing), `express-session` (auth state)

## 🛠️ How to Run Locally

1. Clone the repository.
2. Navigate to the `server` directory: `cd server`
3. Install dependencies: `npm install`
4. Create a `.env` file in the `server` directory and add:
   ```env
   PORT=5000
   SESSION_SECRET=your_secret_key_here