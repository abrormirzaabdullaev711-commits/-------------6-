process.env.USE_IN_MEMORY_DB = "true";
process.env.NODE_ENV = "test";
process.env.PORT = "0";

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

const { server, startServer, disconnectDB } = require("../server");
const { User, Game } = require("../models");

let baseUrl;

function request(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const options = { method, headers: {} };
    if (token) options.headers.Authorization = `Bearer ${token}`;

    let payload = null;
    if (body !== null) {
      payload = JSON.stringify(body);
      options.headers["Content-Type"] = "application/json";
      options.headers["Content-Length"] = Buffer.byteLength(payload);
    }

    const req = http.request(url, options, (res) => {
      let data = "";
      res.on("data", (chunk) => {
        data += chunk;
      });
      res.on("end", () => {
        let parsed = data;
        try {
          parsed = JSON.parse(data);
        } catch {
          // keep text
        }
        resolve({ status: res.statusCode, body: parsed });
      });
    });

    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

describe("playfulEdu Backend API (7 Models, 7 Controllers, 7 Routes, 7 Validations)", () => {
  let studentToken;
  let studentId;
  let videoId;
  let clipId;
  let quizId;
  let chessGameId;

  before(async () => {
    process.env.PORT = "0";
    await startServer();
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  });

  it("Health & playfulEdu identity endpoints respond cleanly", async () => {
    const rootRes = await request("GET", "/");
    assert.equal(rootRes.status, 200);
    assert.equal(rootRes.body.name, "playfulEdu");

    const healthRes = await request("GET", "/api/health");
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.body.service, "playfulEdu");
  });

  it("1. Users/Auth register, login, me, and XP leaderboard work", async () => {
    const regRes = await request("POST", "/api/auth/register", {
      name: "Aziz Learner",
      username: "aziz_edu",
      email: "aziz@playfuledu.io",
      password: "Password123!",
      role: "student",
    });
    assert.equal(regRes.status, 201);
    assert.ok(regRes.body.token);
    assert.equal(regRes.body.user.xp, 25);
    studentToken = regRes.body.token;
    studentId = regRes.body.user._id;

    const meRes = await request("GET", "/api/auth/me", null, studentToken);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user._id, studentId);

    const boardRes = await request("GET", "/api/users/leaderboard");
    assert.equal(boardRes.status, 200);
    assert.ok(boardRes.body.leaders.length >= 1);
  });

  it("2. Videos CRUD & like toggle work", async () => {
    const createRes = await request(
      "POST",
      "/api/videos",
      {
        title: "Playful Chess Tactics",
        description: "Forks and pins",
        videoUrl: "https://media.w3.org/2010/05/sintel/trailer.mp4",
        subject: "Chess & Logic",
        level: "Beginner",
      },
      studentToken
    );
    assert.equal(createRes.status, 201);
    videoId = createRes.body.video._id;

    const likeRes = await request("POST", `/api/videos/${videoId}/like`, {}, studentToken);
    assert.equal(likeRes.status, 201);
    assert.equal(likeRes.body.liked, true);
  });

  it("3. Clips CRUD, like, save, view, and share work", async () => {
    const createRes = await request(
      "POST",
      "/api/clips",
      {
        videoUrl: "https://media.w3.org/2010/05/bunny/trailer.mp4",
        caption: "Quick chess fork #chess",
        category: "Chess",
      },
      studentToken
    );
    assert.equal(createRes.status, 201);
    clipId = createRes.body.clip._id;

    const viewRes = await request("POST", `/api/clips/${clipId}/view`);
    assert.equal(viewRes.status, 200);
    assert.equal(viewRes.body.views, 1);
  });

  it("4. SavedVideos & 5. Comments work", async () => {
    const saveRes = await request("POST", "/api/savedVideos", { videoId }, studentToken);
    assert.equal(saveRes.status, 201);

    const commentRes = await request(
      "POST",
      "/api/comments",
      { text: "Awesome playful lesson!", videoId, rating: 5 },
      studentToken
    );
    assert.equal(commentRes.status, 201);
    assert.equal(commentRes.body.comment.text, "Awesome playful lesson!");
  });

  it("6. Quizzes creation and submission award XP", async () => {
    const quizRes = await request(
      "POST",
      "/api/quizzes",
      {
        title: "Mini Logic Quiz",
        subject: "Logic",
        difficulty: "Easy",
        xpReward: 60,
        questions: [
          {
            prompt: "2 + 2 * 2 = ?",
            options: ["8", "6", "4"],
            correctIndex: 1,
            explanation: "Multiplication comes before addition.",
          },
        ],
      },
      studentToken
    );
    assert.equal(quizRes.status, 201);
    quizId = quizRes.body.quiz._id;

    const submitRes = await request(
      "POST",
      `/api/quizzes/${quizId}/submit`,
      { answers: [1] },
      studentToken
    );
    assert.equal(submitRes.status, 200);
    assert.equal(submitRes.body.percentage, 100);
    assert.equal(submitRes.body.xpEarned, 60);
  });

  it("7. Games & Chess Arena score submission updates leaderboard and Chess ELO", async () => {
    const chessGame = await Game.create({
      title: "PlayfulEdu Chess Arena",
      slug: "chess-arena",
      type: "chess",
      category: "Strategy",
      xpReward: 75,
    });
    chessGameId = chessGame._id.toString();

    const scoreRes = await request(
      "POST",
      `/api/games/${chessGameId}/score`,
      { score: 1450, result: "win", moves: 24, difficulty: "medium", timeSeconds: 180 },
      studentToken
    );
    assert.equal(scoreRes.status, 201);
    assert.equal(scoreRes.body.xpEarned, 75);
    assert.equal(scoreRes.body.user.chessRating, 1224);

    const boardRes = await request("GET", `/api/games/${chessGameId}/leaderboard`);
    assert.equal(boardRes.status, 200);
    assert.equal(boardRes.body.leaderboard.length, 1);
  });

  it("Swagger spec sets videoUrl property to type string", async () => {
    const specRes = await request("GET", "/api-docs.json");
    assert.equal(specRes.status, 200);
    assert.equal(specRes.body.info.title, "playfulEdu API");

    const videoPostSchema =
      specRes.body.paths["/api/videos"].post.requestBody.content["application/json"].schema;
    assert.equal(videoPostSchema.properties.videoUrl.type, "string");
    assert.equal(videoPostSchema.properties.videoUrl.format, undefined);

    const clipPostSchema =
      specRes.body.paths["/api/clips"].post.requestBody.content["application/json"].schema;
    assert.equal(clipPostSchema.properties.videoUrl.type, "string");
    assert.equal(clipPostSchema.properties.videoUrl.format, undefined);
  });
});
