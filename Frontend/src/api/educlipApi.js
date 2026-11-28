import apiClient from './client';

const withCompatId = (item) => {
  if (!item || typeof item !== 'object') return item;
  const copy = { ...item };
  if (copy._id !== undefined && copy.id === undefined) {
    copy.id = copy._id;
  } else if (copy.id !== undefined && copy._id === undefined) {
    copy._id = copy.id;
  }
  if (copy.author) copy.author = withCompatId(copy.author);
  if (copy.owner) copy.owner = withCompatId(copy.owner);
  if (copy.video) copy.video = withCompatId(copy.video);
  if (copy.clip) copy.clip = withCompatId(copy.clip);
  if (copy.user) copy.user = withCompatId(copy.user);
  return copy;
};

export const authApi = {
  register: (payload) => {
    const roleMap = { student: 'user', instructor: 'creator' };
    const normalized = {
      ...payload,
      name: payload.name || payload.username,
      role: roleMap[payload.role] || payload.role || 'user',
    };
    return apiClient.post('/auth/register', normalized).then((res) => ({
      ...res.data,
      user: withCompatId(res.data?.user),
    }));
  },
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

export const videosApi = {
  list: (params = {}) =>
    apiClient.get('/videos', { params }).then((res) => ({
      ...res.data,
      videos: (res.data?.videos || []).map(withCompatId),
    })),
  getFollowingFeed: (params = {}) =>
    apiClient.get('/videos/feed', { params }).then((res) => ({
      ...res.data,
      videos: (res.data?.videos || []).map(withCompatId),
    })),
  getById: (id) =>
    apiClient.get(`/videos/${id}`).then((res) => {
      const video = withCompatId(res.data?.video || res.data);
      return { ...res.data, video };
    }),
  create: (payload) =>
    apiClient.post('/videos', payload).then((res) => {
      const video = withCompatId(res.data?.video || res.data);
      return { ...res.data, video };
    }),
  update: (id, payload) =>
    apiClient.patch(`/videos/${id}`, payload).then((res) => {
      const video = withCompatId(res.data?.video || res.data);
      return { ...res.data, video };
    }),
  remove: (id) => apiClient.delete(`/videos/${id}`).then((res) => res.data),
};

export const clipsApi = {
  list: (params = {}) =>
    apiClient.get('/clips', { params }).then((res) => ({
      ...res.data,
      clips: (res.data?.clips || []).map(withCompatId),
    })),
  getFollowingFeed: (params = {}) =>
    apiClient.get('/clips/feed', { params }).then((res) => ({
      ...res.data,
      clips: (res.data?.clips || []).map(withCompatId),
    })),
  getById: (id) =>
    apiClient.get(`/clips/${id}`).then((res) => withCompatId(res.data)),
  create: (payload) =>
    apiClient.post('/clips', payload).then((res) => withCompatId(res.data)),
  update: (id, payload) =>
    apiClient.patch(`/clips/${id}`, payload).then((res) => withCompatId(res.data)),
  remove: (id) => apiClient.delete(`/clips/${id}`).then((res) => res.data),
  toggleLike: (id) => apiClient.post(`/clips/${id}/like`).then((res) => res.data),
  toggleSave: (id) => apiClient.post(`/clips/${id}/save`).then((res) => res.data),
  incrementView: (id) => apiClient.post(`/clips/${id}/view`).then((res) => res.data),
  incrementShare: (id) => apiClient.post(`/clips/${id}/share`).then((res) => res.data),
  getComments: (id) =>
    apiClient.get(`/clips/${id}/comments`).then((res) => (res.data || []).map(withCompatId)),
  addComment: (id, text) =>
    apiClient.post(`/clips/${id}/comments`, { text }).then((res) => withCompatId(res.data)),
};

export const savedApi = {
  list: () =>
    apiClient.get('/savedVideos').then((res) => {
      const list = Array.isArray(res.data) ? res.data : res.data?.savedVideos || [];
      return { savedVideos: list.map(withCompatId) };
    }),
  save: (videoId) =>
    apiClient.post('/savedVideos', { videoId: String(videoId) }).then((res) => {
      const savedVideo = withCompatId(res.data?.savedVideo || res.data);
      return { ...res.data, savedVideo };
    }),
  saveClip: (clipId) =>
    apiClient.post('/savedVideos', { clipId: String(clipId) }).then((res) => {
      const savedVideo = withCompatId(res.data?.savedVideo || res.data);
      return { ...res.data, savedVideo };
    }),
  remove: (id) => apiClient.delete(`/savedVideos/${id}`).then((res) => res.data),
};

export const usersApi = {
  list: () =>
    apiClient.get('/users').then((res) => {
      const list = Array.isArray(res.data) ? res.data : res.data?.users || [];
      return { users: list.map(withCompatId) };
    }),
  search: (query) =>
    apiClient.get('/users/search', { params: { query } }).then((res) => {
      const list = Array.isArray(res.data) ? res.data : res.data?.users || [];
      return { users: list.map(withCompatId) };
    }),
  getById: (id) =>
    apiClient.get(`/users/${id}`).then((res) => {
      const user = withCompatId(res.data?.user || res.data);
      return { ...res.data, user };
    }),
  update: (id, payload) =>
    apiClient.patch(`/users/${id}`, payload).then((res) => withCompatId(res.data)),
};

export const postsApi = {
  list: (params = {}) =>
    apiClient.get('/posts', { params }).then((res) => ({
      ...res.data,
      posts: (res.data?.posts || []).map(withCompatId),
    })),
  getFollowingFeed: (params = {}) =>
    apiClient.get('/posts/feed', { params }).then((res) => ({
      ...res.data,
      posts: (res.data?.posts || []).map(withCompatId),
    })),
  create: (payload) => apiClient.post('/posts', payload).then((res) => withCompatId(res.data)),
  update: (id, payload) =>
    apiClient.patch(`/posts/${id}`, payload).then((res) => withCompatId(res.data)),
  remove: (id) => apiClient.delete(`/posts/${id}`).then((res) => res.data),
};

export const commentsApi = {
  list: (params = {}) =>
    apiClient.get('/comments', { params }).then((res) => (res.data || []).map(withCompatId)),
  create: (payload) =>
    apiClient.post('/comments', payload).then((res) => withCompatId(res.data)),
  remove: (id) => apiClient.delete(`/comments/${id}`).then((res) => res.data),
};

export const likesApi = {
  toggle: (payload) => apiClient.post('/likes/toggle', payload).then((res) => res.data),
};

export const followApi = {
  follow: (userId) => apiClient.post(`/follow/${userId}`).then((res) => res.data),
  unfollow: (userId) => apiClient.delete(`/follow/${userId}`).then((res) => res.data),
  getFollowers: (userId) =>
    apiClient.get(`/followers/${userId}`).then((res) => (res.data || []).map(withCompatId)),
  getFollowing: (userId) =>
    apiClient.get(`/following/${userId}`).then((res) => (res.data || []).map(withCompatId)),
};

export const conversationsApi = {
  list: () =>
    apiClient.get('/conversations').then((res) => (res.data || []).map(withCompatId)),
  getById: (id) =>
    apiClient.get(`/conversations/${id}`).then((res) => withCompatId(res.data)),
  create: (payload) =>
    apiClient.post('/conversations', payload).then((res) => withCompatId(res.data)),
};

export const messagesApi = {
  list: (conversationId) =>
    apiClient.get(`/messages/${conversationId}`).then((res) => (res.data || []).map(withCompatId)),
  send: (payload) => apiClient.post('/messages', payload).then((res) => withCompatId(res.data)),
  markRead: (id) => apiClient.patch(`/messages/${id}/read`).then((res) => res.data),
  remove: (id) => apiClient.delete(`/messages/${id}`).then((res) => res.data),
};

export const notificationsApi = {
  list: () =>
    apiClient.get('/notifications').then((res) => (res.data || []).map(withCompatId)),
  unreadCount: () => apiClient.get('/notifications/unread-count').then((res) => res.data),
  markRead: (id) => apiClient.patch(`/notifications/${id}/read`).then((res) => res.data),
  markAllRead: () => apiClient.patch('/notifications/read-all').then((res) => res.data),
  remove: (id) => apiClient.delete(`/notifications/${id}`).then((res) => res.data),
};

export const adminApi = {
  stats: () => apiClient.get('/admin/stats').then((res) => res.data),
  users: (params = {}) => apiClient.get('/admin/users', { params }).then((res) => res.data),
  banUser: (id, payload) => apiClient.patch(`/admin/users/${id}/ban`, payload).then((res) => res.data),
  reports: (params = {}) => apiClient.get('/admin/reports', { params }).then((res) => res.data),
  reviewReport: (id, payload) =>
    apiClient.patch(`/admin/reports/${id}`, payload).then((res) => res.data),
};
