import apiClient from './client';

const withCompatId = (item) => {
  if (!item || typeof item !== 'object') return item;
  const copy = { ...item };
  if (copy._id !== undefined && copy.id === undefined) copy.id = copy._id;
  else if (copy.id !== undefined && copy._id === undefined) copy._id = copy.id;
  if (copy.author) copy.author = withCompatId(copy.author);
  if (copy.owner) copy.owner = withCompatId(copy.owner);
  if (copy.video) copy.video = withCompatId(copy.video);
  if (copy.clip) copy.clip = withCompatId(copy.clip);
  if (copy.user) copy.user = withCompatId(copy.user);
  return copy;
};

export const authApi = {
  register: (payload) =>
    apiClient
      .post('/auth/register', {
        ...payload,
        name: payload.name || payload.username,
      })
      .then((res) => ({ ...res.data, user: withCompatId(res.data?.user) })),
  login: (payload) =>
    apiClient.post('/auth/login', payload).then((res) => ({
      ...res.data,
      user: withCompatId(res.data?.user),
    })),
  getMe: () =>
    apiClient.get('/auth/me').then((res) => ({
      ...res.data,
      user: withCompatId(res.data?.user),
    })),
};

export const usersApi = {
  list: () =>
    apiClient.get('/users').then((res) => ({
      users: (res.data?.users || []).map(withCompatId),
    })),
  leaderboard: (params = {}) =>
    apiClient.get('/users/leaderboard', { params }).then((res) => ({
      leaders: (res.data?.leaders || []).map(withCompatId),
    })),
  search: (query) =>
    apiClient.get('/users/search', { params: { query } }).then((res) => ({
      users: (res.data?.users || []).map(withCompatId),
    })),
  getById: (id) =>
    apiClient.get(`/users/${id}`).then((res) => ({
      ...res.data,
      user: withCompatId(res.data?.user),
    })),
  update: (id, payload) =>
    apiClient.patch(`/users/${id}`, payload).then((res) => ({
      ...res.data,
      user: withCompatId(res.data?.user),
    })),
};

export const videosApi = {
  list: (params = {}) =>
    apiClient.get('/videos', { params }).then((res) => ({
      ...res.data,
      videos: (res.data?.videos || []).map(withCompatId),
    })),
  getById: (id) =>
    apiClient.get(`/videos/${id}`).then((res) => ({
      ...res.data,
      video: withCompatId(res.data?.video || res.data),
    })),
  create: (payload) =>
    apiClient.post('/videos', payload).then((res) => ({
      ...res.data,
      video: withCompatId(res.data?.video || res.data),
    })),
  update: (id, payload) =>
    apiClient.patch(`/videos/${id}`, payload).then((res) => ({
      ...res.data,
      video: withCompatId(res.data?.video || res.data),
    })),
  remove: (id) => apiClient.delete(`/videos/${id}`).then((res) => res.data),
  toggleLike: (id) => apiClient.post(`/videos/${id}/like`).then((res) => res.data),
};

export const clipsApi = {
  list: (params = {}) =>
    apiClient.get('/clips', { params }).then((res) => ({
      ...res.data,
      clips: (res.data?.clips || []).map(withCompatId),
    })),
  getById: (id) =>
    apiClient.get(`/clips/${id}`).then((res) => withCompatId(res.data?.clip || res.data)),
  create: (payload) =>
    apiClient.post('/clips', payload).then((res) => withCompatId(res.data?.clip || res.data)),
  update: (id, payload) =>
    apiClient.patch(`/clips/${id}`, payload).then((res) => withCompatId(res.data?.clip || res.data)),
  remove: (id) => apiClient.delete(`/clips/${id}`).then((res) => res.data),
  toggleLike: (id) => apiClient.post(`/clips/${id}/like`).then((res) => res.data),
  toggleSave: (id) => apiClient.post(`/clips/${id}/save`).then((res) => res.data),
  incrementView: (id) => apiClient.post(`/clips/${id}/view`).then((res) => res.data),
  incrementShare: (id) => apiClient.post(`/clips/${id}/share`).then((res) => res.data),
};

export const savedApi = {
  list: () =>
    apiClient.get('/savedVideos').then((res) => ({
      savedVideos: (res.data?.savedVideos || []).map(withCompatId),
    })),
  save: (videoId) =>
    apiClient.post('/savedVideos', { videoId: String(videoId) }).then((res) => ({
      ...res.data,
      savedVideo: withCompatId(res.data?.savedVideo || res.data),
    })),
  saveClip: (clipId) =>
    apiClient.post('/savedVideos', { clipId: String(clipId) }).then((res) => ({
      ...res.data,
      savedVideo: withCompatId(res.data?.savedVideo || res.data),
    })),
  remove: (id) => apiClient.delete(`/savedVideos/${id}`).then((res) => res.data),
};

export const commentsApi = {
  list: (params = {}) =>
    apiClient.get('/comments', { params }).then((res) =>
      (res.data?.comments || []).map(withCompatId)
    ),
  create: (payload) =>
    apiClient.post('/comments', payload).then((res) => withCompatId(res.data?.comment || res.data)),
  remove: (id) => apiClient.delete(`/comments/${id}`).then((res) => res.data),
};

export const quizzesApi = {
  list: (params = {}) =>
    apiClient.get('/quizzes', { params }).then((res) => ({
      quizzes: (res.data?.quizzes || []).map(withCompatId),
    })),
  getById: (id) =>
    apiClient.get(`/quizzes/${id}`).then((res) => ({
      quiz: withCompatId(res.data?.quiz),
    })),
  create: (payload) =>
    apiClient.post('/quizzes', payload).then((res) => ({
      quiz: withCompatId(res.data?.quiz),
    })),
  submit: (id, answers) =>
    apiClient.post(`/quizzes/${id}/submit`, { answers }).then((res) => ({
      ...res.data,
      user: res.data?.user ? withCompatId(res.data.user) : null,
    })),
  remove: (id) => apiClient.delete(`/quizzes/${id}`).then((res) => res.data),
};

export const gamesApi = {
  list: (params = {}) =>
    apiClient.get('/games', { params }).then((res) => ({
      games: (res.data?.games || []).map(withCompatId),
    })),
  getById: (id) =>
    apiClient.get(`/games/${id}`).then((res) => ({
      game: withCompatId(res.data?.game),
    })),
  submitScore: (id, payload) =>
    apiClient.post(`/games/${id}/score`, payload).then((res) => ({
      ...res.data,
      user: res.data?.user ? withCompatId(res.data.user) : null,
    })),
  leaderboard: (id, limit = 15) =>
    apiClient.get(`/games/${id}/leaderboard`, { params: { limit } }).then((res) => res.data),
};
