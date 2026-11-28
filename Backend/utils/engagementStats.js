const { Like, Comment } = require("../models");

/**
 * Attach likesCount, commentsCount, and optional isLiked flags to Video or Post Mongoose docs.
 * @param {Array<Object>} records Mongoose documents or plain objects
 * @param {"video"|"post"|"clip"} refField Foreign key field name on Like and Comment
 * @param {string|null} currentUserId Optional authenticated user ID string
 */
async function attachEngagementCounts(records, refField, currentUserId = null) {
  if (!Array.isArray(records) || records.length === 0) {
    return [];
  }

  const ids = records.map((item) => item._id || item.id);

  const [likes, comments] = await Promise.all([
    Like.find({ [refField]: { $in: ids } }).select(`${refField} user`).lean(),
    Comment.find({ [refField]: { $in: ids } }).select(refField).lean(),
  ]);

  const likeMap = new Map();
  const likedByUser = new Set();
  for (const like of likes) {
    const key = String(like[refField]);
    likeMap.set(key, (likeMap.get(key) || 0) + 1);
    if (currentUserId && String(like.user) === String(currentUserId)) {
      likedByUser.add(key);
    }
  }

  const commentMap = new Map();
  for (const comment of comments) {
    const key = String(comment[refField]);
    commentMap.set(key, (commentMap.get(key) || 0) + 1);
  }

  return records.map((item) => {
    const plain = typeof item.toJSON === "function" ? item.toJSON() : { ...item };
    const key = String(plain._id || plain.id);
    plain.likesCount = likeMap.get(key) || 0;
    plain.commentsCount = commentMap.get(key) || 0;
    if (currentUserId) {
      plain.isLiked = likedByUser.has(key);
    }
    return plain;
  });
}

module.exports = { attachEngagementCounts };
