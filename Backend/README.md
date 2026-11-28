# Vibe Backend API

Social media platform backend built with **Node.js**, **Express.js**, **PostgreSQL**, **Sequelize ORM**, **Joi**, **JWT**, **bcryptjs**, and **Socket.IO**.

## Project Structure

```text
Backend/
├── config/
│   └── database.js
├── controllers/
│   ├── auth.controller.js
│   ├── comment.controller.js
│   ├── conversation.controller.js
│   ├── follow.controller.js
│   ├── game.controller.js
│   ├── message.controller.js
│   ├── notification.controller.js
│   ├── post.controller.js
│   ├── savedVideo.controller.js
│   ├── user.controller.js
│   └── video.controller.js
├── middleware/
│   ├── auth.js
│   └── errorHandler.js
├── models/
│   ├── index.js
│   ├── user.model.js
│   ├── video.model.js
│   ├── post.model.js
│   ├── comment.model.js
│   ├── savedVideo.model.js
│   ├── follow.model.js
│   ├── conversation.model.js
│   ├── conversationParticipant.model.js
│   ├── message.model.js
│   ├── game.model.js
│   └── notification.model.js
├── routes/
│   ├── authRoute.js
│   ├── userRoute.js
│   ├── videoRoute.js
│   ├── postRoute.js
│   ├── commentRoute.js
│   ├── savedVideoRoute.js
│   ├── followRoute.js
│   ├── conversationRoute.js
│   ├── messageRoute.js
│   ├── gameRoute.js
│   └── notificationRoute.js
├── validation/
│   ├── userValidation.js
│   ├── videoValidation.js
│   ├── postValidation.js
│   └── commentValidation.js
├── tests/
│   └── vibe.test.js
├── .env.example
└── server.js
```

## Installation & Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a PostgreSQL database (for example `vibe_db`):
   ```sql
   CREATE DATABASE vibe_db;
   ```

3. Copy `.env.example` to `.env` and fill in your PostgreSQL credentials:
   ```bash
   cp .env.example .env
   ```

4. Start the server:
   - Development: `npm run dev`
   - Production: `npm start`

5. Run tests:
   ```bash
   npm test
   ```

## Main API Endpoints

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Users**: `GET /api/users/search?query=`, `POST /api/users`, `GET /api/users`, `GET /api/users/:id`, `PATCH /api/users/:id`, `DELETE /api/users/:id`
- **Videos**: `POST /api/videos`, `GET /api/videos`, `GET /api/videos/:id`, `PATCH /api/videos/:id`, `DELETE /api/videos/:id`
- **Posts**: `POST /api/posts`, `GET /api/posts`, `GET /api/posts/:id`, `PATCH /api/posts/:id`, `DELETE /api/posts/:id`
- **Comments**: `POST /api/comments`, `GET /api/comments`, `GET /api/comments/:id`, `PATCH /api/comments/:id`, `DELETE /api/comments/:id`
- **Saved Videos**: `POST /api/savedVideos`, `GET /api/savedVideos`, `DELETE /api/savedVideos/:id`
- **Follow System**: `POST /api/follow/:userId`, `DELETE /api/follow/:userId`, `GET /api/followers/:userId`, `GET /api/following/:userId`
- **Messenger**: `POST /api/conversations`, `GET /api/conversations`, `GET /api/conversations/:id`, `POST /api/messages`, `GET /api/messages/:conversationId`, `PATCH /api/messages/:id/read`, `DELETE /api/messages/:id`
- **Games**: `POST /api/games`, `GET /api/games`, `GET /api/games/:id`, `PATCH /api/games/:id`, `DELETE /api/games/:id`
- **Notifications**: `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `DELETE /api/notifications/:id`
- **Health Check**: `GET /api/health`
