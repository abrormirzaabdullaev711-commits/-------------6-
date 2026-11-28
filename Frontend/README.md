# EduClip Frontend

Modern React + Vite + Tailwind CSS frontend for the **EduClip** educational video-sharing platform.

## Features

- **Explore Lessons (`/`)**: Search by title, filter by subject or author, sort by newest or most viewed, paginate results, with loading skeletons, error recovery, and empty states.
- **Video Details (`/videos/:id`)**: HTML5 & YouTube/Vimeo video player, view counter, author details, related lessons, author edit/delete controls, and duplicate-safe Save Video action.
- **Upload Lesson (`/upload`)**: Protected route with client + server validation, loading/success feedback, and instant link to the published lesson.
- **Saved Library (`/saved`)**: Protected route displaying bookmarked lessons with one-click removal.
- **Authentication (`/login`, `/register`)**: JWT-backed login & registration with Axios interceptors and protected route guards.

## Installation & Running Locally

1. Install dependencies:
   ```bash
   cd Frontend
   npm install
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Ensure `VITE_API_URL` points to your running EduClip backend (default `http://localhost:3333`).

3. Start the Vite development server:
   ```bash
   npm run dev
   ```

4. Build for production:
   ```bash
   npm run build
   ```
