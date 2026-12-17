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
    assert.equal(healthRes.body.database, "connected");
    assert.equal(healthRes.body.dialect, "sqlite");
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

  it("Swagger spec removes locks and schemas and documents get, getbyid, search, register, put, delete", async () => {
    const specRes = await request("GET", "/api-docs.json");
    assert.equal(specRes.status, 200);
    const { paths, components } = specRes.body;

    assert.equal(components?.securitySchemes, undefined);
    assert.equal(components?.schemas, undefined);

    for (const [routePath, methods] of Object.entries(paths)) {
      for (const [method, operation] of Object.entries(methods)) {
        assert.equal(
          operation.security,
          undefined,
          `Expected no security lock on ${method.toUpperCase()} ${routePath}`
        );
      }
    }

    assert.ok(paths["/api/auth/register"]?.post);
    const resources = ["users", "videos", "clips", "savedVideos", "comments", "quizzes", "games"];
    for (const resName of resources) {
      assert.ok(paths[`/api/${resName}`]?.get, `Missing GET /api/${resName}`);
      assert.ok(paths[`/api/${resName}/search`]?.get, `Missing GET /api/${resName}/search`);
      assert.ok(paths[`/api/${resName}/{id}`]?.get, `Missing GET /api/${resName}/{id}`);
      assert.ok(paths[`/api/${resName}/{id}`]?.put, `Missing PUT /api/${resName}/{id}`);
      assert.ok(paths[`/api/${resName}/{id}`]?.delete, `Missing DELETE /api/${resName}/{id}`);
    }
  });

  it("New search, getById, and PUT endpoints respond properly", async () => {
    const userPut = await request(
      "PUT",
      `/api/users/${studentId}`,
      { bio: "Updated via PUT" },
      studentToken
    );
    assert.equal(userPut.status, 200);
    assert.equal(userPut.body.user.bio, "Updated via PUT");

    const videoSearch = await request("GET", "/api/videos/search?query=Chess");
    assert.equal(videoSearch.status, 200);
    assert.ok(videoSearch.body.videos.length >= 1);

    const videoPut = await request(
      "PUT",
      `/api/videos/${videoId}`,
      { title: "Updated Chess Tactics" },
      studentToken
    );
    assert.equal(videoPut.status, 200);
    assert.equal(videoPut.body.video.title, "Updated Chess Tactics");

    const clipSearch = await request("GET", "/api/clips/search?query=fork");
    assert.equal(clipSearch.status, 200);
    assert.ok(clipSearch.body.clips.length >= 1);

    const clipPut = await request(
      "PUT",
      `/api/clips/${clipId}`,
      { caption: "Updated chess fork #chess" },
      studentToken
    );
    assert.equal(clipPut.status, 200);
    assert.equal(clipPut.body.clip.caption, "Updated chess fork #chess");

    const savedSearch = await request("GET", "/api/savedVideos/search?query=Updated", null, studentToken);
    assert.equal(savedSearch.status, 200);
    assert.ok(savedSearch.body.savedVideos.length >= 1);
    const savedId = savedSearch.body.savedVideos[0]._id;

    const savedById = await request("GET", `/api/savedVideos/${savedId}`, null, studentToken);
    assert.equal(savedById.status, 200);
    assert.equal(savedById.body.savedVideo._id, savedId);

    const savedPut = await request(
      "PUT",
      `/api/savedVideos/${savedId}`,
      { notes: "Must rewatch" },
      studentToken
    );
    assert.equal(savedPut.status, 200);
    assert.equal(savedPut.body.savedVideo.notes, "Must rewatch");

    const commentSearch = await request("GET", "/api/comments/search?query=Awesome");
    assert.equal(commentSearch.status, 200);
    assert.ok(commentSearch.body.comments.length >= 1);
    const commentId = commentSearch.body.comments[0]._id;

    const commentById = await request("GET", `/api/comments/${commentId}`);
    assert.equal(commentById.status, 200);
    assert.equal(commentById.body.comment._id, commentId);

    const commentPut = await request(
      "PUT",
      `/api/comments/${commentId}`,
      { text: "Updated awesome lesson!", rating: 5 },
      studentToken
    );
    assert.equal(commentPut.status, 200);
    assert.equal(commentPut.body.comment.text, "Updated awesome lesson!");

    const quizSearch = await request("GET", "/api/quizzes/search?query=Logic");
    assert.equal(quizSearch.status, 200);
    assert.ok(quizSearch.body.quizzes.length >= 1);

    const quizPut = await request(
      "PUT",
      `/api/quizzes/${quizId}`,
      { title: "Updated Logic Quiz" },
      studentToken
    );
    assert.equal(quizPut.status, 200);
    assert.equal(quizPut.body.quiz.title, "Updated Logic Quiz");

    const gameSearch = await request("GET", "/api/games/search?query=Chess");
    assert.equal(gameSearch.status, 200);
    assert.ok(gameSearch.body.games.length >= 1);
  });

  it("SQL relational behavior: login, duplicates, sort=likes, clip like/save/share, and deletes work", async () => {
    const loginRes = await request("POST", "/api/auth/login", {
      email: "aziz@playfuledu.io",
      password: "Password123!",
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.token);

    const dupRes = await request("POST", "/api/auth/register", {
      name: "Duplicate",
      username: "aziz_edu",
      email: "other@playfuledu.io",
      password: "Password123!",
    });
    assert.equal(dupRes.status, 409);

    const userSearch = await request("GET", "/api/users/search?query=Aziz");
    assert.equal(userSearch.status, 200);
    assert.equal(userSearch.body.users.length, 1);

    const profileRes = await request("GET", `/api/users/${studentId}`);
    assert.equal(profileRes.status, 200);
    assert.equal(profileRes.body.user.videosCount, 1);
    assert.equal(profileRes.body.user.clipsCount, 1);

    const videosByLikes = await request("GET", "/api/videos?sort=likes", null, studentToken);
    assert.equal(videosByLikes.status, 200);
    assert.equal(videosByLikes.body.videos[0].likesCount, 1);
    assert.equal(videosByLikes.body.videos[0].isLiked, true);

    const videoDetail = await request("GET", `/api/videos/${videoId}`, null, studentToken);
    assert.equal(videoDetail.status, 200);
    assert.equal(videoDetail.body.video.views, 1);
    assert.equal(videoDetail.body.video.commentsCount, 1);

    const clipLike = await request("POST", `/api/clips/${clipId}/like`, {}, studentToken);
    assert.equal(clipLike.status, 201);
    assert.equal(clipLike.body.liked, true);
    assert.equal(clipLike.body.likesCount, 1);

    const clipSave = await request("POST", `/api/clips/${clipId}/save`, {}, studentToken);
    assert.equal(clipSave.status, 201);
    assert.equal(clipSave.body.saved, true);
    assert.equal(clipSave.body.savesCount, 1);

    const clipShare = await request("POST", `/api/clips/${clipId}/share`);
    assert.equal(clipShare.status, 200);
    assert.equal(clipShare.body.shares, 1);

    const clipsByLikes = await request("GET", "/api/clips?sort=likes", null, studentToken);
    assert.equal(clipsByLikes.status, 200);
    assert.equal(clipsByLikes.body.clips[0].likesCount, 1);
    assert.equal(clipsByLikes.body.clips[0].commentsCount, 0);

    const dupSave = await request("POST", "/api/savedVideos", { videoId }, studentToken);
    assert.equal(dupSave.status, 409);

    const saveClipRes = await request("POST", "/api/savedVideos", { clipId }, studentToken);
    assert.equal(saveClipRes.status, 201);

    const quizUpdateQuestions = await request(
      "PUT",
      `/api/quizzes/${quizId}`,
      {
        questions: [
          {
            prompt: "3 * 3 = ?",
            options: ["6", "9"],
            correctIndex: 1,
            explanation: "3 times 3 is 9.",
          },
        ],
      },
      studentToken
    );
    assert.equal(quizUpdateQuestions.status, 200);
    assert.equal(quizUpdateQuestions.body.quiz.questionsCount, 1);
    assert.equal(quizUpdateQuestions.body.quiz.questions[0].prompt, "3 * 3 = ?");

    const delQuiz = await request("DELETE", `/api/quizzes/${quizId}`, null, studentToken);
    assert.equal(delQuiz.status, 200);

    const delClip = await request("DELETE", `/api/clips/${clipId}`, null, studentToken);
    assert.equal(delClip.status, 200);

    const delVideo = await request("DELETE", `/api/videos/${videoId}`, null, studentToken);
    assert.equal(delVideo.status, 200);
  });
});
