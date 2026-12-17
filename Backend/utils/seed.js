const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const { connectDB, disconnectDB, getDialect } = require("../config/db");
const {
  User,
  Video,
  VideoLike,
  Clip,
  ClipLike,
  ClipSave,
  SavedVideo,
  Comment,
  Quiz,
  QuizQuestion,
  Game,
  GameScore,
} = require("../models");

const SAMPLE_USERS = [
  {
    name: "Dr. Elena Vance",
    username: "elena_physics",
    email: "elena@playfuledu.io",
    password: "password123",
    role: "instructor",
    bio: "Quantum physics, calculus & visual learning creator on playfulEdu.",
    xp: 840,
    streak: 14,
    chessRating: 1490,
    chessStats: { wins: 12, losses: 4, draws: 2 },
    badges: ["Playful Pioneer", "Lesson Creator", "Physics Wizard", "Chess Tactician"],
  },
  {
    name: "Prof. Marcus Chen",
    username: "marcus_dev",
    email: "marcus@playfuledu.io",
    password: "password123",
    role: "instructor",
    bio: "Algorithms, Node.js, and Chess strategy coach.",
    xp: 960,
    streak: 19,
    chessRating: 1620,
    chessStats: { wins: 18, losses: 3, draws: 3 },
    badges: ["Playful Pioneer", "Lesson Creator", "Chess Tactician", "Grandmaster Mind"],
  },
  {
    name: "Sara Student",
    username: "sara_learner",
    email: "sara@playfuledu.io",
    password: "password123",
    role: "student",
    bio: "Exploring CS, mathematics, interactive quizzes, and blitz chess!",
    xp: 420,
    streak: 7,
    chessRating: 1285,
    chessStats: { wins: 5, losses: 2, draws: 1 },
    badges: ["Playful Pioneer", "Quiz Ace 100%", "Chess Tactician"],
  },
  {
    name: "GM Kasparov Bot",
    username: "gm_astra",
    email: "astra@playfuledu.io",
    password: "password123",
    role: "creator",
    bio: "Tactical chess strategist & puzzle master.",
    xp: 1250,
    streak: 30,
    chessRating: 1850,
    chessStats: { wins: 34, losses: 2, draws: 4 },
    badges: ["Grandmaster Mind", "Quiz Architect", "Chess Tactician"],
  },
];

function buildGames(users) {
  const [elena, marcus, sara, astra] = users;
  return [
    {
      title: "PlayfulEdu Chess Arena",
      slug: "chess-arena",
      type: "chess",
      category: "Strategy",
      difficulty: "Adaptive",
      xpReward: 75,
      gameUrl: "/games?play=chess-arena",
      thumbnail:
        "https://images.unsplash.com/photo-1529699211952-734e80c4d42b?auto=format&fit=crop&w=900&q=80",
      description:
        "Full interactive Chess engine with legal move highlights, castling, en passant, pawn promotion, checkmate detection, Pass & Play mode, and smart AI opponent!",
      rules: [
        "Play as White against AI (Easy, Medium, Hard) or challenge a friend in 2-Player mode.",
        "Includes full Castling, En Passant, Pawn Promotion, Undo, and Board Flip.",
        "Win matches to climb the playfulEdu Chess ELO leaderboard and earn +75 XP!",
      ],
      playsCount: 142,
      scores: [
        { userId: astra.id, username: astra.username, score: 1850, result: "win", moves: 28, difficulty: "hard", timeSeconds: 210 },
        { userId: marcus.id, username: marcus.username, score: 1620, result: "win", moves: 34, difficulty: "medium", timeSeconds: 295 },
        { userId: sara.id, username: sara.username, score: 1285, result: "win", moves: 41, difficulty: "easy", timeSeconds: 340 },
      ],
    },
    {
      title: "Memory Flip Lab",
      slug: "memory-flip",
      type: "memory",
      category: "Brain",
      difficulty: "Easy",
      xpReward: 40,
      gameUrl: "/games?play=memory-flip",
      thumbnail:
        "https://images.unsplash.com/photo-1611996575749-79a3a250f948?auto=format&fit=crop&w=900&q=80",
      description:
        "Flip 3D animated STEM & Chess cards, build combo streaks, and clear the grid in minimum moves.",
      rules: [
        "Match all symbol pairs before running out of combo momentum.",
        "Consecutive matches trigger 2x and 3x score multipliers!",
      ],
      playsCount: 89,
      scores: [
        { userId: elena.id, username: elena.username, score: 920, result: "completed", moves: 18, difficulty: "4x4", timeSeconds: 38 },
        { userId: sara.id, username: sara.username, score: 780, result: "completed", moves: 22, difficulty: "4x4", timeSeconds: 49 },
      ],
    },
    {
      title: "Math Blitz Arcade",
      slug: "math-blitz",
      type: "math",
      category: "Mathematics",
      difficulty: "Medium",
      xpReward: 50,
      gameUrl: "/games?play=math-blitz",
      thumbnail:
        "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=900&q=80",
      description:
        "60-second lightning mental arithmetic challenge with combo streaks and rising difficulty.",
      rules: [
        "Solve addition, subtraction, multiplication, and algebra expressions fast.",
        "Every 3 correct answers in a row increases your streak multiplier!",
      ],
      playsCount: 115,
      scores: [
        { userId: marcus.id, username: marcus.username, score: 1140, result: "completed", moves: 26, difficulty: "medium", timeSeconds: 60 },
        { userId: elena.id, username: elena.username, score: 980, result: "completed", moves: 22, difficulty: "medium", timeSeconds: 60 },
      ],
    },
    {
      title: "Code & Science Scramble",
      slug: "word-scramble",
      type: "word",
      category: "Vocabulary",
      difficulty: "Medium",
      xpReward: 45,
      gameUrl: "/games?play=word-scramble",
      thumbnail:
        "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=900&q=80",
      description:
        "Unscramble programming, physics, and chess master terms against the clock with optional clues.",
      rules: [
        "Unscramble 8 STEM & Chess vocabulary words.",
        "Use a hint if stuck, or solve pure for maximum bonus points.",
      ],
      playsCount: 64,
      scores: [
        { userId: sara.id, username: sara.username, score: 690, result: "completed", moves: 8, difficulty: "standard", timeSeconds: 74 },
      ],
    },
    {
      title: "Speed Typing Lab",
      slug: "speed-typing",
      type: "typing",
      category: "Computer Science",
      difficulty: "Medium",
      xpReward: 50,
      gameUrl: "/games?play=speed-typing",
      thumbnail:
        "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=900&q=80",
      description:
        "Race through clean code snippets and science facts while tracking real-time WPM and accuracy.",
      rules: [
        "Type the highlighted prompt accurately with zero hesitation.",
        "Your final score combines WPM and accuracy percentage.",
      ],
      playsCount: 73,
      scores: [
        { userId: marcus.id, username: marcus.username, score: 860, result: "completed", moves: 1, difficulty: "code", timeSeconds: 32 },
      ],
    },
    {
      title: "Logic 2048 Powers",
      slug: "logic-2048",
      type: "puzzle",
      category: "Logic",
      difficulty: "Hard",
      xpReward: 60,
      gameUrl: "/games?play=logic-2048",
      thumbnail:
        "https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=900&q=80",
      description:
        "Slide and merge powers of 2 to reach 2048 — sharpen binary intuition while having fun!",
      rules: [
        "Use Arrow Keys or on-screen directional buttons to slide all tiles.",
        "Matching numbers merge into the next power of 2.",
      ],
      playsCount: 98,
      scores: [
        { userId: astra.id, username: astra.username, score: 2480, result: "completed", moves: 145, difficulty: "classic", timeSeconds: 185 },
      ],
    },
  ];
}

function buildQuizzes(users) {
  const [elena, marcus, , astra] = users;
  return [
    {
      title: "Chess Tactics & Endgame Foundations",
      description: "Test your knowledge of forks, pins, castling rules, and basic checkmate patterns.",
      subject: "Chess & Logic",
      difficulty: "Medium",
      xpReward: 80,
      playsCount: 54,
      authorId: astra.id,
      questions: [
        {
          prompt: "Which piece is the ONLY piece that can jump over other pieces on the chessboard?",
          options: ["Bishop", "Knight", "Rook", "Queen"],
          correctIndex: 1,
          explanation: "Knights move in an L-shape and can leap over both friendly and enemy pieces.",
        },
        {
          prompt: "When is castling NOT legal in chess?",
          options: [
            "When your bishop has moved",
            "When your king is currently in check",
            "When the opponent's queen is still on the board",
            "During the first 10 moves",
          ],
          correctIndex: 1,
          explanation: "You cannot castle out of check, through check, or into check.",
        },
        {
          prompt: "How many squares can a pawn advance on its very first move?",
          options: ["Only 1 square", "1 or 2 squares", "Up to 3 squares", "Any number of squares"],
          correctIndex: 1,
          explanation: "On its initial rank, a pawn may advance either 1 or 2 squares forward if unobstructed.",
        },
        {
          prompt: "What happens when a player has no legal moves left and their King is NOT in check?",
          options: ["Checkmate", "En Passant", "Stalemate (Draw)", "Promotion"],
          correctIndex: 2,
          explanation: "No legal moves without being in check is a stalemate, resulting in a draw.",
        },
      ],
    },
    {
      title: "Algorithms & Big-O Speedrun",
      description: "Master time complexity, binary search, and data structure trade-offs.",
      subject: "Computer Science",
      difficulty: "Medium",
      xpReward: 65,
      playsCount: 78,
      authorId: marcus.id,
      questions: [
        {
          prompt: "What is the worst-case time complexity of Binary Search on a sorted array of size n?",
          options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
          correctIndex: 1,
          explanation: "Binary search halves the search interval at each step, yielding O(log n).",
        },
        {
          prompt: "Which data structure operates in FIFO (First-In, First-Out) order?",
          options: ["Stack", "Queue", "Binary Heap", "Hash Table"],
          correctIndex: 1,
          explanation: "A Queue removes elements in the same order they were added (FIFO).",
        },
        {
          prompt: "Which HTTP status code means 'Resource Created'?",
          options: ["200", "201", "204", "409"],
          correctIndex: 1,
          explanation: "201 Created indicates a request succeeded and led to a new resource.",
        },
      ],
    },
    {
      title: "Calculus & Physics Intuition",
      description: "Connect derivatives, motion, and quantum concepts without rote memorization.",
      subject: "Physics",
      difficulty: "Hard",
      xpReward: 90,
      playsCount: 41,
      authorId: elena.id,
      questions: [
        {
          prompt: "The derivative of position x(t) with respect to time t represents:",
          options: ["Acceleration", "Velocity", "Momentum", "Kinetic Energy"],
          correctIndex: 1,
          explanation: "Instantaneous rate of change of position over time is velocity v(t) = dx/dt.",
        },
        {
          prompt: "In the double-slit experiment, electrons create an interference pattern because:",
          options: [
            "They bounce off air molecules",
            "They exhibit wave-like superposition",
            "Gravity pulls them inward",
            "They travel faster than light",
          ],
          correctIndex: 1,
          explanation: "Quantum particles propagate as probability waves that interfere with themselves.",
        },
        {
          prompt: "What is the derivative of sin(x)?",
          options: ["-sin(x)", "cos(x)", "-cos(x)", "tan(x)"],
          correctIndex: 1,
          explanation: "d/dx [sin(x)] = cos(x).",
        },
      ],
    },
  ];
}

function buildVideos(users) {
  const [elena, marcus, sara, astra] = users;
  const now = Date.now();
  const hour = 60 * 60 * 1000;

  return [
    {
      title: "Chess Opening Principles: Control the Center & Castle Early",
      description:
        "Learn the 3 golden opening principles in Chess: fight for d4/d5/e4/e5, develop knights before bishops, and safeguard your king early.",
      subject: "Chess & Logic",
      category: "Strategy",
      level: "Beginner",
      videoUrl: "https://media.w3.org/2010/05/sintel/trailer.mp4",
      thumbnail:
        "https://images.unsplash.com/photo-1529699211952-734e80c4d42b?auto=format&fit=crop&w=900&q=80",
      authorId: astra.id,
      views: 3420,
      likeUserIds: [elena.id, marcus.id, sara.id],
      duration: 420,
      createdAt: new Date(now - 1 * hour),
    },
    {
      title: "Binary Search Trees & Big-O Intuition in 10 Minutes",
      description:
        "A visual breakdown of how binary search trees balance lookups, insertions, and deletions in O(log n) average time.",
      subject: "Computer Science",
      category: "Education",
      level: "Intermediate",
      videoUrl: "https://media.w3.org/2010/05/bunny/trailer.mp4",
      thumbnail:
        "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=900&q=80",
      authorId: marcus.id,
      views: 2842,
      likeUserIds: [elena.id, sara.id],
      duration: 600,
      createdAt: new Date(now - 3 * hour),
    },
    {
      title: "Derivatives Explained Visually: Slopes & Tangent Lines",
      description:
        "Understand why limits give us instantaneous rates of change and how derivatives power physics and AI optimization.",
      subject: "Mathematics",
      category: "Education",
      level: "Beginner",
      videoUrl: "https://vjs.zencdn.net/v/oceans.mp4",
      thumbnail:
        "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=900&q=80",
      authorId: elena.id,
      views: 2490,
      likeUserIds: [marcus.id, sara.id],
      duration: 480,
      createdAt: new Date(now - 6 * hour),
    },
    {
      title: "Quantum Superposition & Wave-Particle Duality Simplified",
      description:
        "Explore the double-slit experiment and why electrons behave like probability waves until measured.",
      subject: "Physics",
      category: "Science",
      level: "Advanced",
      videoUrl: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
      thumbnail:
        "https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?auto=format&fit=crop&w=900&q=80",
      authorId: elena.id,
      views: 3120,
      likeUserIds: [sara.id],
      duration: 540,
      createdAt: new Date(now - 14 * hour),
    },
    {
      title: "REST APIs, JWT Auth & SQL Schema Design",
      description:
        "Build clean Express + Sequelize SQL backends with Joi validation, JWT auth, and Swagger documentation.",
      subject: "Computer Science",
      category: "Tech",
      level: "Intermediate",
      videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
      thumbnail:
        "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=900&q=80",
      authorId: marcus.id,
      views: 4180,
      likeUserIds: [elena.id, astra.id],
      duration: 720,
      createdAt: new Date(now - 24 * hour),
    },
    {
      title: "Cellular Respiration: ATP Production Step-by-Step",
      description:
        "Follow glucose through glycolysis, the Krebs cycle, and the electron transport chain.",
      subject: "Biology",
      category: "Science",
      level: "Beginner",
      videoUrl: "https://www.w3schools.com/html/movie.mp4",
      thumbnail:
        "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=900&q=80",
      authorId: sara.id,
      views: 1165,
      likeUserIds: [elena.id],
      duration: 390,
      createdAt: new Date(now - 36 * hour),
    },
  ];
}

function buildClips(users) {
  const [elena, marcus, sara, astra] = users;
  const now = Date.now();
  const min = 60 * 1000;

  return [
    {
      caption: "3-move Checkmate trap every beginner must spot! #chess #playfuledu",
      videoUrl: "https://media.w3.org/2010/05/sintel/trailer.mp4",
      thumbnail:
        "https://images.unsplash.com/photo-1529699211952-734e80c4d42b?auto=format&fit=crop&w=720&q=80",
      ownerId: astra.id,
      category: "Chess",
      tags: ["chess", "tactics", "strategy"],
      views: 4120,
      likeUserIds: [elena.id, marcus.id, sara.id],
      duration: 24,
      createdAt: new Date(now - 5 * min),
    },
    {
      caption: "CSS @keyframes trick for silky 60fps card animations #css #frontend",
      videoUrl: "https://media.w3.org/2010/05/bunny/trailer.mp4",
      thumbnail:
        "https://images.unsplash.com/photo-1587620962725-abab7fe55159?auto=format&fit=crop&w=720&q=80",
      ownerId: marcus.id,
      category: "Tech",
      tags: ["css", "keyframes", "react"],
      views: 3420,
      likeUserIds: [elena.id, sara.id],
      duration: 22,
      createdAt: new Date(now - 15 * min),
    },
    {
      caption: "60-second Physics trick: why gyroscopes defy gravity! #science",
      videoUrl: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
      thumbnail:
        "https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?auto=format&fit=crop&w=720&q=80",
      ownerId: elena.id,
      category: "Science",
      tags: ["physics", "science"],
      views: 2890,
      likeUserIds: [marcus.id],
      duration: 18,
      createdAt: new Date(now - 30 * min),
    },
    {
      caption: "Visualizing Fourier transforms in 30 seconds #math #animation",
      videoUrl: "https://vjs.zencdn.net/v/oceans.mp4",
      thumbnail:
        "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=720&q=80",
      ownerId: elena.id,
      category: "Education",
      tags: ["math", "fourier"],
      views: 5190,
      likeUserIds: [marcus.id, sara.id],
      duration: 30,
      createdAt: new Date(now - 60 * min),
    },
    {
      caption: "3 SQL indexing tips every backend dev should know #nodejs #sql",
      videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
      thumbnail:
        "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=720&q=80",
      ownerId: marcus.id,
      category: "Tech",
      tags: ["sql", "postgres", "backend"],
      views: 1940,
      likeUserIds: [sara.id],
      duration: 28,
      createdAt: new Date(now - 120 * min),
    },
  ];
}

async function seedDatabase({ reset = false, onlyIfEmpty = true } = {}) {
  const [videoCount, gameCount, quizCount] = await Promise.all([
    Video.count(),
    Game.count(),
    Quiz.count(),
  ]);

  if (onlyIfEmpty && videoCount > 0 && gameCount > 0 && quizCount > 0 && !reset) {
    return { skipped: true, videoCount, gameCount, quizCount };
  }

  if (reset) {
    await VideoLike.destroy({ where: {} });
    await ClipLike.destroy({ where: {} });
    await ClipSave.destroy({ where: {} });
    await SavedVideo.destroy({ where: {} });
    await Comment.destroy({ where: {} });
    await QuizQuestion.destroy({ where: {} });
    await Quiz.destroy({ where: {} });
    await GameScore.destroy({ where: {} });
    await Game.destroy({ where: {} });
    await Clip.destroy({ where: {} });
    await Video.destroy({ where: {} });
    await User.destroy({ where: {} });
  }

  const users = [];
  for (const userData of SAMPLE_USERS) {
    let user = await User.findOne({ where: { email: userData.email } });
    if (!user) {
      user = await User.create(userData);
    }
    users.push(user);
  }

  const createdVideos = [];
  if ((await Video.count()) === 0 || reset) {
    for (const v of buildVideos(users)) {
      const { likeUserIds = [], ...videoFields } = v;
      const video = await Video.create(videoFields);
      if (likeUserIds.length > 0) {
        await VideoLike.bulkCreate(
          likeUserIds.map((userId) => ({ videoId: video.id, userId }))
        );
      }
      createdVideos.push(video);
    }
  }

  const createdClips = [];
  if ((await Clip.count()) === 0 || reset) {
    for (const c of buildClips(users)) {
      const { likeUserIds = [], ...clipFields } = c;
      const clip = await Clip.create(clipFields);
      if (likeUserIds.length > 0) {
        await ClipLike.bulkCreate(
          likeUserIds.map((userId) => ({ clipId: clip.id, userId }))
        );
      }
      createdClips.push(clip);
    }
  }

  const createdQuizzes = [];
  if ((await Quiz.count()) === 0 || reset) {
    for (const q of buildQuizzes(users)) {
      const { questions = [], ...quizFields } = q;
      const quiz = await Quiz.create(quizFields);
      if (questions.length > 0) {
        await QuizQuestion.bulkCreate(
          questions.map((item, orderIndex) => ({
            quizId: quiz.id,
            orderIndex,
            ...item,
          }))
        );
      }
      createdQuizzes.push(quiz);
    }
  }

  const createdGames = [];
  if ((await Game.count()) === 0 || reset) {
    for (const g of buildGames(users)) {
      const { scores = [], ...gameFields } = g;
      const game = await Game.create(gameFields);
      if (scores.length > 0) {
        await GameScore.bulkCreate(
          scores.map((s) => ({
            gameId: game.id,
            ...s,
          }))
        );
      }
      createdGames.push(game);
    }
  }

  const sara = users[2];
  if (sara && createdVideos.length >= 2) {
    await SavedVideo.bulkCreate([
      { userId: sara.id, videoId: createdVideos[0].id, notes: "Great chess opening checklist!" },
      { userId: sara.id, videoId: createdVideos[1].id, notes: "Review before algorithms exam." },
    ]).catch(() => {});

    await Comment.create({
      text: "This explanation clicked immediately! Going to try the Chess Arena next.",
      userId: sara.id,
      videoId: createdVideos[0].id,
      rating: 5,
    }).catch(() => {});
  }

  return {
    skipped: false,
    dialect: getDialect(),
    usersCount: users.length,
    videosCount: createdVideos.length,
    clipsCount: createdClips.length,
    quizzesCount: createdQuizzes.length,
    gamesCount: createdGames.length,
  };
}

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      const result = await seedDatabase({ reset: true, onlyIfEmpty: false });
      console.log("playfulEdu SQL seed complete:", result);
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
