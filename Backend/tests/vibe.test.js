process.env.USE_IN_MEMORY_DB = "true";
process.env.NODE_ENV = "test";
process.env.PORT = "0";

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

const { server, startServer, disconnectDB } = require("../server");
const { User } = require("../models");

let baseUrl;

function request(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const options = {
      method,
      headers: {},
    };

    if (token) {
      options.headers.Authorization = `Bearer ${token}`;
    }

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
          // leave as plain text
        }
        resolve({ status: res.statusCode, body: parsed });
      });
    });

    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

describe("Vibe Backend API (MongoDB / Mongoose)", () => {
  let aliceToken;
  let aliceId;
  let bobToken;
  let bobId;
  let superadminToken;
  let videoId;
  let reelId;
  let clipId;
  let postId;
  let commentId;
  let conversationId;
  let messageId;
  let gameId;
  let reportId;

  before(async () => {
    process.env.PORT = "0";
    await startServer();
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;

    await User.create({
      name: "Super Admin",
      username: "superadmin",
      email: "superadmin@vibe.app",
      address: "HQ",
      password: "Password123!",
      role: "superadmin",
    });

    const loginRes = await request("POST", "/api/auth/login", {
      email: "superadmin@vibe.app",
      password: "Password123!",
    });
    superadminToken = loginRes.body.token;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  });

  it("GET / and GET /api/health return healthy status", async () => {
    const rootRes = await request("GET", "/");
    assert.equal(rootRes.status, 200);
    assert.equal(rootRes.body.health, "/api/health");

    const healthRes = await request("GET", "/api/health");
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.body.status, "ok");
    assert.equal(healthRes.body.database, "connected");
  });

  it("Auth register/login blocks admin/superadmin self-registration, hashes passwords, and never exposes passwords", async () => {
    const adminAttempt = await request("POST", "/api/auth/register", {
      name: "Hacker",
      username: "hacker1",
      email: "hacker@vibe.app",
      password: "Password123!",
      role: "superadmin",
    });
    assert.equal(adminAttempt.status, 403);

    const aliceRes = await request("POST", "/api/auth/register", {
      name: "Alice Vibe",
      username: "alicevibe",
      email: "Alice@Vibe.app",
      address: "123 Vibe Street",
      password: "Password123!",
      role: "creator",
    });
    assert.equal(aliceRes.status, 201);
    assert.ok(aliceRes.body.token);
    assert.equal(aliceRes.body.user.email, "alice@vibe.app");
    assert.equal(aliceRes.body.user.address, "123 Vibe Street");
    assert.equal(aliceRes.body.user.password, undefined);
    aliceToken = aliceRes.body.token;
    aliceId = aliceRes.body.user._id;

    const bobRes = await request("POST", "/api/auth/register", {
      name: "Bob Vibe",
      username: "bobvibe",
      email: "bob@vibe.app",
      password: "Password123!",
    });
    assert.equal(bobRes.status, 201);
    assert.equal(bobRes.body.user.password, undefined);
    bobToken = bobRes.body.token;
    bobId = bobRes.body.user._id;

    const meRes = await request("GET", "/api/auth/me", null, aliceToken);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user._id, aliceId);
    assert.equal(meRes.body.user.password, undefined);
  });

  it("Users search, ObjectId validation, address/password update, and authorization work", async () => {
    const badIdRes = await request("GET", "/api/users/not-an-objectid");
    assert.equal(badIdRes.status, 400);

    const searchRes = await request("GET", "/api/users/search?query=alice");
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.length, 1);

    const profileRes = await request("GET", `/api/users/${aliceId}`);
    assert.equal(profileRes.status, 200);
    assert.equal(profileRes.body.followersCount, 0);
    assert.equal(profileRes.body.password, undefined);

    const forbiddenUpdate = await request(
      "PATCH",
      `/api/users/${aliceId}`,
      { bio: "Hacked" },
      bobToken
    );
    assert.equal(forbiddenUpdate.status, 403);

    const validUpdate = await request(
      "PATCH",
      `/api/users/${aliceId}`,
      {
        bio: "Video creator on Vibe",
        address: "456 Creator Ave",
        password: "NewPassword456!",
      },
      aliceToken
    );
    assert.equal(validUpdate.status, 200);
    assert.equal(validUpdate.body.bio, "Video creator on Vibe");
    assert.equal(validUpdate.body.address, "456 Creator Ave");
    assert.equal(validUpdate.body.password, undefined);

    const loginWithNewPw = await request("POST", "/api/auth/login", {
      email: "alice@vibe.app",
      password: "NewPassword456!",
    });
    assert.equal(loginWithNewPw.status, 200);
  });

  it("Clips CRUD, pagination, like/unlike, comments, save, share, and view counts work", async () => {
    const createClipRes = await request(
      "POST",
      "/api/clips",
      {
        videoUrl: "https://example.com/clip1.mp4",
        caption: "Vertical dance challenge #vibe",
        category: "Entertainment",
        duration: 20,
      },
      aliceToken
    );
    assert.equal(createClipRes.status, 201);
    assert.equal(createClipRes.body.caption, "Vertical dance challenge #vibe");
    assert.equal(createClipRes.body.owner._id, aliceId);
    clipId = createClipRes.body._id;

    const listClipsRes = await request("GET", "/api/clips?page=1&limit=5", null, bobToken);
    assert.equal(listClipsRes.status, 200);
    assert.ok(listClipsRes.body.clips.length >= 1);
    assert.equal(listClipsRes.body.pagination.page, 1);

    const viewRes = await request("POST", `/api/clips/${clipId}/view`);
    assert.equal(viewRes.status, 200);
    assert.equal(viewRes.body.views, 1);

    const shareRes = await request("POST", `/api/clips/${clipId}/share`);
    assert.equal(shareRes.status, 200);
    assert.equal(shareRes.body.shares, 1);

    const likeClipRes = await request("POST", `/api/clips/${clipId}/like`, {}, bobToken);
    assert.equal(likeClipRes.status, 201);
    assert.equal(likeClipRes.body.liked, true);
    assert.equal(likeClipRes.body.likesCount, 1);

    const unlikeClipRes = await request("POST", `/api/clips/${clipId}/like`, {}, bobToken);
    assert.equal(unlikeClipRes.status, 200);
    assert.equal(unlikeClipRes.body.liked, false);
    assert.equal(unlikeClipRes.body.likesCount, 0);

    const saveClipRes = await request("POST", `/api/clips/${clipId}/save`, {}, bobToken);
    assert.equal(saveClipRes.status, 201);
    assert.equal(saveClipRes.body.saved, true);

    const commentClipRes = await request(
      "POST",
      `/api/clips/${clipId}/comments`,
      { text: "Awesome vertical clip!" },
      bobToken
    );
    assert.equal(commentClipRes.status, 201);
    assert.equal(commentClipRes.body.text, "Awesome vertical clip!");

    const updateClipRes = await request(
      "PATCH",
      `/api/clips/${clipId}`,
      { caption: "Updated vertical clip caption" },
      aliceToken
    );
    assert.equal(updateClipRes.status, 200);
    assert.equal(updateClipRes.body.caption, "Updated vertical clip caption");
  });

  it("Videos & Reels CRUD, view counter, and feeds work", async () => {
    const videoRes = await request(
      "POST",
      "/api/videos",
      {
        title: "Full Node.js Tutorial",
        description: "Learn Node.js and Express",
        videoUrl: "https://example.com/node.mp4",
        subject: "Computer Science",
        category: "Education",
        duration: 600,
      },
      aliceToken
    );
    assert.equal(videoRes.status, 201);
    videoId = videoRes.body._id;

    const detailRes = await request("GET", `/api/videos/${videoId}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.views, 1);

    const badReel = await request(
      "POST",
      "/api/reels",
      {
        title: "Too Long Reel",
        videoUrl: "https://example.com/long.mp4",
        duration: 240,
      },
      aliceToken
    );
    assert.equal(badReel.status, 400);

    const reelRes = await request(
      "POST",
      "/api/reels",
      {
        title: "Quick Dance Clip",
        videoUrl: "https://example.com/reel.mp4",
        category: "Entertainment",
        duration: 25,
      },
      aliceToken
    );
    assert.equal(reelRes.status, 201);
    assert.equal(reelRes.body.type, "reel");
    reelId = reelRes.body._id;

    const reelsList = await request("GET", "/api/reels");
    assert.equal(reelsList.status, 200);
    assert.equal(reelsList.body.reels.length, 1);
    assert.equal(reelsList.body.reels[0]._id, reelId);
  });

  it("Follows, SavedVideos, Posts, Comments, and Likes work together", async () => {
    const followRes = await request("POST", `/api/follow/${aliceId}`, null, bobToken);
    assert.equal(followRes.status, 201);

    const followersRes = await request("GET", `/api/followers/${aliceId}`);
    assert.equal(followersRes.status, 200);
    assert.equal(followersRes.body.length, 1);
    assert.equal(followersRes.body[0]._id, bobId);

    const saveRes = await request("POST", "/api/savedVideos", { videoId }, bobToken);
    assert.equal(saveRes.status, 201);

    const dupSave = await request("POST", "/api/savedVideos", { videoId }, bobToken);
    assert.equal(dupSave.status, 409);

    const postRes = await request(
      "POST",
      "/api/posts",
      { text: "Hello Vibe community!" },
      aliceToken
    );
    assert.equal(postRes.status, 201);
    postId = postRes.body._id;

    const feedRes = await request("GET", "/api/posts/feed", null, bobToken);
    assert.equal(feedRes.status, 200);
    assert.equal(feedRes.body.posts.length, 1);

    const commentRes = await request(
      "POST",
      "/api/comments",
      { text: "Awesome post!", postId },
      bobToken
    );
    assert.equal(commentRes.status, 201);
    commentId = commentRes.body._id;

    const likePost = await request("POST", "/api/likes/toggle", { postId }, bobToken);
    assert.equal(likePost.status, 201);
    assert.equal(likePost.body.liked, true);
    assert.equal(likePost.body.likesCount, 1);

    const likeComment = await request("POST", "/api/likes/toggle", { commentId }, aliceToken);
    assert.equal(likeComment.status, 201);
    assert.equal(likeComment.body.liked, true);

    const unlikePost = await request("POST", "/api/likes/toggle", { postId }, bobToken);
    assert.equal(unlikePost.status, 200);
    assert.equal(unlikePost.body.liked, false);
    assert.equal(unlikePost.body.likesCount, 0);
  });

  it("Messenger conversations, messages, and notifications work", async () => {
    const convRes = await request(
      "POST",
      "/api/conversations",
      { recipientId: aliceId },
      bobToken
    );
    assert.equal(convRes.status, 201);
    conversationId = convRes.body._id;

    const msgRes = await request(
      "POST",
      "/api/messages",
      { conversationId, text: "Hey Alice!" },
      bobToken
    );
    assert.equal(msgRes.status, 201);
    messageId = msgRes.body._id;

    const convDetail = await request("GET", `/api/conversations/${conversationId}`, null, aliceToken);
    assert.equal(convDetail.status, 200);
    assert.equal(convDetail.body.messages.length, 1);

    const readMsg = await request("PATCH", `/api/messages/${messageId}/read`, null, aliceToken);
    assert.equal(readMsg.status, 200);
    assert.equal(readMsg.body.isRead, true);

    const unreadRes = await request("GET", "/api/notifications/unread-count", null, aliceToken);
    assert.equal(unreadRes.status, 200);
    assert.ok(unreadRes.body.unreadCount >= 1);

    const markAllRes = await request("PATCH", "/api/notifications/read-all", null, aliceToken);
    assert.equal(markAllRes.status, 200);

    const unreadAfter = await request("GET", "/api/notifications/unread-count", null, aliceToken);
    assert.equal(unreadAfter.body.unreadCount, 0);
  });

  it("Mini games creation, score submission, and leaderboard work", async () => {
    const forbiddenGame = await request(
      "POST",
      "/api/games",
      {
        title: "Snake",
        gameUrl: "https://example.com/snake",
        category: "Arcade",
      },
      bobToken
    );
    assert.equal(forbiddenGame.status, 403);

    const gameRes = await request(
      "POST",
      "/api/games",
      {
        title: "Vibe Snake",
        gameUrl: "https://example.com/snake",
        category: "Arcade",
      },
      superadminToken
    );
    assert.equal(gameRes.status, 201);
    gameId = gameRes.body._id;

    const scoreRes = await request(
      "POST",
      `/api/games/${gameId}/score`,
      { score: 1500 },
      bobToken
    );
    assert.equal(scoreRes.status, 201);

    const boardRes = await request("GET", `/api/games/${gameId}/leaderboard`);
    assert.equal(boardRes.status, 200);
    assert.equal(boardRes.body.leaderboard.length, 1);
    assert.equal(boardRes.body.leaderboard[0].score, 1500);
  });

  it("Superadmin dashboard, reporting, moderation, and user banning work", async () => {
    const reportRes = await request(
      "POST",
      "/api/reports",
      {
        targetType: "post",
        targetId: postId,
        reason: "Spam content",
      },
      bobToken
    );
    assert.equal(reportRes.status, 201);
    reportId = reportRes.body._id;

    const forbiddenStats = await request("GET", "/api/admin/stats", null, bobToken);
    assert.equal(forbiddenStats.status, 403);

    const statsRes = await request("GET", "/api/admin/stats", null, superadminToken);
    assert.equal(statsRes.status, 200);
    assert.ok(statsRes.body.stats.totalUsers >= 3);
    assert.ok(statsRes.body.stats.totalClips >= 1);
    assert.equal(statsRes.body.stats.pendingReports, 1);

    const reviewRes = await request(
      "PATCH",
      `/api/admin/reports/${reportId}`,
      { status: "resolved", moderatorNote: "Removed post" },
      superadminToken
    );
    assert.equal(reviewRes.status, 200);
    assert.equal(reviewRes.body.status, "resolved");

    const delPost = await request("DELETE", `/api/admin/content/post/${postId}`, null, superadminToken);
    assert.equal(delPost.status, 200);

    const roleRes = await request(
      "PATCH",
      `/api/admin/users/${aliceId}/role`,
      { role: "admin" },
      superadminToken
    );
    assert.equal(roleRes.status, 200);
    assert.equal(roleRes.body.user.role, "admin");

    const banRes = await request(
      "PATCH",
      `/api/admin/users/${bobId}/ban`,
      { isBanned: true, banReason: "Spamming" },
      superadminToken
    );
    assert.equal(banRes.status, 200);
    assert.equal(banRes.body.user.isBanned, true);

    const bannedMe = await request("GET", "/api/auth/me", null, bobToken);
    assert.equal(bannedMe.status, 403);

    const bannedLogin = await request("POST", "/api/auth/login", {
      email: "bob@vibe.app",
      password: "Password123!",
    });
    assert.equal(bannedLogin.status, 403);
  });

  it("Swagger OpenAPI spec (/api-docs.json) and UI (/api-docs/) expose documented endpoints", async () => {
    const specRes = await request("GET", "/api-docs.json");
    assert.equal(specRes.status, 200);
    assert.equal(specRes.body.openapi, "3.0.0");
    assert.ok(specRes.body.paths["/api/health"]);
    assert.ok(specRes.body.paths["/api/auth/login"]);
    assert.ok(specRes.body.paths["/api/videos"]);
    assert.ok(specRes.body.paths["/api/clips"]);
    assert.ok(specRes.body.paths["/api/savedVideos"]);
    assert.ok(specRes.body.paths["/api/admin/stats"]);

    const uiRes = await request("GET", "/api-docs/");
    assert.equal(uiRes.status, 200);
    assert.ok(typeof uiRes.body === "string" && uiRes.body.includes("swagger-ui"));
  });
});
