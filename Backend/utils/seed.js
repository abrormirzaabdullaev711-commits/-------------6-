const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const { connectDB, disconnectDB } = require("../config/db");
const { User, Video, Clip, Post, SavedVideo } = require("../models");

const SAMPLE_USERS = [
  {
    name: "Dr. Elena Vance",
    username: "dr_elena_vance",
    email: "elena@educlip.io",
    address: "San Francisco, CA",
    password: "password123",
    role: "creator",
    bio: "Physics & math educator sharing bite-sized visual clips.",
  },
  {
    name: "Prof. Marcus Chen",
    username: "prof_marcus_chen",
    email: "marcus@educlip.io",
    address: "Seattle, WA",
    password: "password123",
    role: "creator",
    bio: "Software engineer & CS instructor.",
  },
  {
    name: "Sara Student",
    username: "sara_student",
    email: "sara@educlip.io",
    address: "Austin, TX",
    password: "password123",
    role: "user",
    bio: "Curious learner exploring science, coding, and design.",
  },
];

function buildSampleVideos(users) {
  const [elena, marcus, sara] = users;
  const now = Date.now();
  const hour = 60 * 60 * 1000;

  return [
    {
      title: "Binary Search Trees & Big-O Intuition in 10 Minutes",
      description:
        "A visual breakdown of how binary search trees balance lookups, insertions, and deletions in O(log n) average time, with real coding interview patterns.",
      subject: "Computer Science",
      category: "Education",
      videoUrl: "https://media.w3.org/2010/05/sintel/trailer.mp4",
      thumbnail:
        "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=900&q=80",
      author: marcus._id,
      views: 1842,
      createdAt: new Date(now - 2 * hour),
    },
    {
      title: "Derivatives Explained Visually: Slopes, Rates & Tangent Lines",
      description:
        "Stop memorizing power rules blindly. Understand why limits give us instantaneous rates of change and how derivatives power physics and optimization.",
      subject: "Mathematics",
      category: "Education",
      videoUrl: "https://media.w3.org/2010/05/bunny/trailer.mp4",
      thumbnail:
        "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=900&q=80",
      author: elena._id,
      views: 2490,
      createdAt: new Date(now - 6 * hour),
    },
    {
      title: "Quantum Superposition & Wave-Particle Duality Simplified",
      description:
        "Explore the double-slit experiment and why electrons behave like probability waves until measured, explained with clean physical analogies.",
      subject: "Physics",
      category: "Science",
      videoUrl: "https://vjs.zencdn.net/v/oceans.mp4",
      thumbnail:
        "https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?auto=format&fit=crop&w=900&q=80",
      author: elena._id,
      views: 3120,
      createdAt: new Date(now - 14 * hour),
    },
    {
      title: "Cellular Respiration: ATP Production Step-by-Step",
      description:
        "Follow glucose through glycolysis, the Krebs cycle, and the electron transport chain to see how mitochondria fuel every living cell.",
      subject: "Biology",
      category: "Science",
      videoUrl: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
      thumbnail:
        "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=900&q=80",
      author: sara._id,
      views: 965,
      createdAt: new Date(now - 24 * hour),
    },
    {
      title: "REST APIs, JWT Auth & HTTP Status Codes Deep Dive",
      description:
        "Learn how modern web backends authenticate users statelessly using JSON Web Tokens, bcrypt password hashing, and clean status semantics.",
      subject: "Computer Science",
      category: "Tech",
      videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
      thumbnail:
        "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=900&q=80",
      author: marcus._id,
      views: 4180,
      createdAt: new Date(now - 48 * hour),
    },
    {
      title: "Linear Algebra: Eigenvalues and Matrix Transformations",
      description:
        "See how matrices stretch and rotate vector spaces, and why eigenvectors remain on their span during linear transformations.",
      subject: "Mathematics",
      category: "Education",
      videoUrl: "https://www.w3schools.com/html/movie.mp4",
      thumbnail:
        "https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=900&q=80",
      author: marcus._id,
      views: 2150,
      createdAt: new Date(now - 96 * hour),
    },
  ];
}

function buildSampleClips(users) {
  const [elena, marcus, sara] = users;
  const now = Date.now();
  const min = 60 * 1000;

  return [
    {
      caption: "Midnight city lights & creative coding flow #coding #vibe",
      videoUrl: "https://media.w3.org/2010/05/sintel/trailer.mp4",
      thumbnail: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=720&q=80",
      owner: marcus._id,
      category: "Tech",
      tags: ["coding", "vibe", "tech"],
      views: 1520,
      likes: [elena._id, sara._id],
      duration: 15,
      createdAt: new Date(now - 5 * min),
    },
    {
      caption: "60-second Physics trick: why gyroscopes defy gravity! #science #physics",
      videoUrl: "https://media.w3.org/2010/05/bunny/trailer.mp4",
      thumbnail: "https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?auto=format&fit=crop&w=720&q=80",
      owner: elena._id,
      category: "Science",
      tags: ["physics", "science", "shorts"],
      views: 3420,
      likes: [marcus._id, sara._id],
      duration: 22,
      createdAt: new Date(now - 15 * min),
    },
    {
      caption: "Morning coffee + UI design sprint on Vibe #design #lifestyle",
      videoUrl: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
      thumbnail: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=720&q=80",
      owner: sara._id,
      category: "Lifestyle",
      tags: ["design", "morning", "vibe"],
      views: 890,
      likes: [elena._id],
      duration: 18,
      createdAt: new Date(now - 30 * min),
    },
    {
      caption: "3 MongoDB indexing tips every backend dev should know #mongodb #nodejs",
      videoUrl: "https://vjs.zencdn.net/v/oceans.mp4",
      thumbnail: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=720&q=80",
      owner: marcus._id,
      category: "Tech",
      tags: ["mongodb", "backend", "tips"],
      views: 4210,
      likes: [elena._id, sara._id],
      duration: 30,
      createdAt: new Date(now - 60 * min),
    },
    {
      caption: "Sunset drive through mountain switchbacks #travel #reels",
      videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
      thumbnail: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=720&q=80",
      owner: sara._id,
      category: "Travel",
      tags: ["travel", "nature", "sunset"],
      views: 2710,
      likes: [marcus._id],
      duration: 28,
      createdAt: new Date(now - 120 * min),
    },
    {
      caption: "Visualizing Fourier transforms in 30 seconds #math #animation",
      videoUrl: "https://www.w3schools.com/html/movie.mp4",
      thumbnail: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=720&q=80",
      owner: elena._id,
      category: "Education",
      tags: ["math", "fourier", "visual"],
      views: 5190,
      likes: [marcus._id, sara._id],
      duration: 30,
      createdAt: new Date(now - 180 * min),
    },
    {
      caption: "Weekend street sports & highlights reel #sports #energy",
      videoUrl: "https://media.w3.org/2010/05/bunny/trailer.mp4",
      thumbnail: "https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=720&q=80",
      owner: marcus._id,
      category: "Entertainment",
      tags: ["sports", "highlights"],
      views: 1875,
      likes: [sara._id],
      duration: 25,
      createdAt: new Date(now - 240 * min),
    },
    {
      caption: "Quick React performance checklist: memo, keys, and IntersectionObserver #react",
      videoUrl: "https://media.w3.org/2010/05/sintel/trailer.mp4",
      thumbnail: "https://images.unsplash.com/photo-1587620962725-abab7fe55159?auto=format&fit=crop&w=720&q=80",
      owner: marcus._id,
      category: "Tech",
      tags: ["react", "frontend", "javascript"],
      views: 3680,
      likes: [elena._id, sara._id],
      duration: 35,
      createdAt: new Date(now - 300 * min),
    },
  ];
}

/**
 * Seed the MongoDB database with sample users, videos, clips, posts, and saved items.
 */
async function seedDatabase({ reset = false, onlyIfEmpty = true } = {}) {
  const [existingVideoCount, existingClipCount] = await Promise.all([
    Video.countDocuments(),
    Clip.countDocuments(),
  ]);

  if (onlyIfEmpty && (existingVideoCount > 0 || existingClipCount > 0) && !reset) {
    return {
      skipped: true,
      videoCount: existingVideoCount,
      clipCount: existingClipCount,
    };
  }

  if (reset) {
    await Promise.all([
      SavedVideo.deleteMany({}),
      Clip.deleteMany({}),
      Video.deleteMany({}),
      Post.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  const users = [];
  for (const userData of SAMPLE_USERS) {
    let user = await User.findOne({ email: userData.email });
    if (!user) {
      user = await User.create(userData);
    }
    users.push(user);
  }

  let createdVideos = [];
  if (existingVideoCount === 0 || reset) {
    createdVideos = await Video.insertMany(buildSampleVideos(users));
  }

  let createdClips = [];
  if (existingClipCount === 0 || reset) {
    createdClips = await Clip.insertMany(buildSampleClips(users));
  }

  const sara = users[2];
  if (sara && createdVideos.length >= 2) {
    await SavedVideo.insertMany([
      { user: sara._id, video: createdVideos[0]._id },
      { user: sara._id, video: createdVideos[2]._id },
    ]).catch(() => {});
  }

  await Post.create({
    text: "Welcome to Vibe! Explore short clips, watch deep-dive videos, and connect with creators.",
    author: users[0]._id,
  }).catch(() => {});

  return {
    skipped: false,
    usersCount: users.length,
    videosCount: createdVideos.length,
    clipsCount: createdClips.length,
  };
}

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      const result = await seedDatabase({ reset: true, onlyIfEmpty: false });
      console.log("Vibe MongoDB seed complete:", result);
      await disconnectDB();
      process.exit(0);
    } catch (error) {
      console.error("Seed failed:", error);
      await disconnectDB();
      process.exit(1);
    }
  })();
}

module.exports = { seedDatabase };
