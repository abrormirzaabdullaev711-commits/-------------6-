# playfulEdu Backend API (SQL + Sequelize)

Interactive learning, educational videos, short study clips, quizzes, and chess/brain games backend built with **Node.js**, **Express 5**, **Sequelize ORM**, **PostgreSQL** (with automatic **SQLite** fallback in development/test), **Joi**, **JWT**, **bcryptjs**, and **Swagger**.

## Project Structure

```text
Backend/
├── config/
│   └── db.js
├── controllers/
│   ├── clip.controller.js
│   ├── comment.controller.js
│   ├── game.controller.js
│   ├── quiz.controller.js
│   ├── savedVideo.controller.js
│   ├── user.controller.js
│   └── video.controller.js
├── middleware/
│   ├── auth.js
│   └── errorHandler.js
├── models/
│   ├── index.js
│   ├── user.model.js
│   ├── video.model.js        (Video + VideoLike)
│   ├── clip.model.js         (Clip + ClipLike + ClipSave)
│   ├── savedVideo.model.js
│   ├── comment.model.js
│   ├── quiz.model.js         (Quiz + QuizQuestion)
│   └── game.model.js         (Game + GameScore)
├── routes/
│   ├── userRoute.js
│   ├── videoRoute.js
│   ├── clipRoute.js
│   ├── savedVideoRoute.js
│   ├── commentRoute.js
│   ├── quizRoute.js
│   └── gameRoute.js
├── swagger/
│   └── swagger.js
├── tests/
│   └── playfuledu.test.js
├── utils/
│   ├── controllerHelpers.js
│   ├── jwt.js
│   └── seed.js
├── validation/
│   └── ...
├── .env.example
└── server.js
```

## Installation & Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a PostgreSQL database (optional in development — if PostgreSQL is not reachable, the server automatically falls back to SQLite at `Backend/data/playfuledu.sqlite`):
   ```sql
   CREATE DATABASE playfuledu;
   ```

3. Copy `.env.example` to `.env` and fill in your PostgreSQL credentials (or `DATABASE_URL`).

4. Seed sample data (optional, `server.js` also seeds automatically when tables are empty):
   ```bash
   npm run seed
   ```

5. Start the server:
   - Development: `npm run dev`
   - Production: `npm start`

6. Run tests:
   ```bash
   npm test
   ```
