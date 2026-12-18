# Campus Radar

**Discover. Connect. Collaborate.**

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-CA4245?style=flat-square&logo=reactrouter&logoColor=white)

---

## About the Project

Campus Radar is a campus community platform designed to bring students, clubs, opportunities and ideas together in one place.

From discovering upcoming events and finding teammates for projects to participating in discussions and exploring student organisations, Campus Radar provides a centralised space for campus engagement and collaboration.

Developed as part of the **Front End Engineering** course at Chitkara University, the project focuses on creating an intuitive, responsive and engaging campus experience using modern frontend technologies.

## Key Features

### 📅 Events

Discover what's happening around campus.

- Browse upcoming campus events.
- Search and filter events by category.
- Explore event posters, schedules and venue details.
- Save interesting events for later.
- Register through external registration links.
- Create and manage events through club accounts.

### 🤝 Crew Calls

Find the right people for your next project.

- Publish recruitment listings for projects and teams.
- Discover opportunities based on interests and skills.
- Apply for available positions.
- Accept or reject applications.
- Track application status.
- Manage available openings and close completed listings.

### 💬 Gather

A space for campus conversations and new ideas.

- Start discussions and interact with the community.
- Participate in single-choice and multiple-choice polls.
- Share ideas through Pitches.
- Support promising proposals.
- Track the progress of community initiatives.
- Engage through comments, replies and reactions.

### 🏛️ Clubs

Explore the organisations that shape campus life.

- Discover student clubs and societies.
- Explore club profiles and activities.
- Browse club events and recruitment opportunities.
- View community posts published by clubs.
- Manage club profiles and published content.

## Personalised Experience

Campus Radar provides separate experiences for student and club accounts, including:

- Personalised dashboards
- User and club profiles
- My Posts
- Saved items
- Archive
- My Applications
- Notification centre
- Account settings

## Technology Stack

| Technology | Purpose |
|---|---|
| React | Component-based user interface |
| JavaScript | Application logic and interactivity |
| React Router | Client-side routing and navigation |
| CSS3 | Styling, animations and responsive layouts |
| Vite | Development server and build tooling |
| localStorage | Browser-based data persistence |
| Lucide | Interface icons |
| ESLint | Code quality checks |

## Getting Started

### Prerequisites

Make sure the following are installed on your system:

- Node.js 24.x
- npm
- Git

### Installation

**1. Clone the repository**

```bash
git clone <repository-url>
cd Campus-Radar
```

**2. Install dependencies**

```bash
npm ci
```

**3. Start the development server**

```bash
npm run dev
```

**4. Open the application**

Visit the local URL displayed in your terminal, typically:

```text
http://localhost:5173
```

Create a student or club account to start exploring Campus Radar.

## Available Commands

| Command | Description |
|---|---|
| `npm ci` | Install project dependencies |
| `npm run dev` | Start the development server |
| `npm run build` | Generate a production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint checks |
| `npm test` | Run automated regression tests |

## Project Structure

```text
Campus-Radar/
│
├── public/              # Public assets
├── src/
│   ├── assets/          # Illustrations, images and fonts
│   ├── components/      # Shared UI components
│   ├── features/        # Feature-specific pages and logic
│   ├── utils/           # Storage and utility functions
│   ├── App.jsx          # Application routing
│   └── main.jsx         # Application entry point
│
├── tests/               # Automated tests
├── index.html
├── package.json
├── vite.config.js
├── eslint.config.js
└── README.md
```

## Application Architecture

Campus Radar follows a feature-based architecture, keeping related pages, components, styles and application logic organised into dedicated modules.

React Router manages navigation between public and protected pages, while localStorage provides persistent browser-based storage for accounts, posts, applications and interactions.

The application is designed as a standalone frontend prototype and does not require a connected backend or database.

## Current Limitations

- Data is stored locally within the user's browser.
- Accounts and activity are not synchronised across devices.
- Authentication is intended for demonstration purposes and is not production-grade.
- Notifications and deadline-related updates occur while the application is active.
- Event registration is handled through external registration links.

Use fictional account information and avoid passwords used on other services.

## Academic Project

| | |
|---|---|
| **University** | Chitkara University |
| **Programme** | Bachelor of Engineering — Computer Science and Engineering |
| **Course** | Front End Engineering |
| **Semester** | III |
| **Academic Year** | 2026–27 |

## Credits and Acknowledgements

- React and the open-source JavaScript ecosystem.
- Lucide for interface icons.
- Google Fonts for typography.
- Young Serif, distributed under the SIL Open Font License.
- Campus illustrations include AI-assisted artwork.

Relevant bundled font licensing information is available in `src/assets/fonts/OFL.txt`. Third-party dependencies retain their respective licences.

---

**Campus Radar — Bringing campus life closer together.**