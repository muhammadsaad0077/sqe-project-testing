import api from './api';

const data = (p) => p.then((r) => r.data.data);

export const authApi = {
  register: (body) => data(api.post('/auth/register', body)),
  login: (body) => data(api.post('/auth/login', body)),
  me: () => data(api.get('/auth/me')),
};
export const dashboardApi = {
  admin: () => data(api.get('/dashboard/admin')),
  student: () => data(api.get('/dashboard/student')),
};
export const examApi = {
  list: () => data(api.get('/exams')),
  get: (id) => data(api.get(`/exams/${id}`)),
  create: (body) => data(api.post('/exams', body)),
  update: (id, body) => data(api.put(`/exams/${id}`, body)),
  remove: (id) => data(api.delete(`/exams/${id}`)),
};
export const questionApi = {
  list: (examId) => data(api.get(`/exams/${examId}/questions`)),
  create: (examId, body) => data(api.post(`/exams/${examId}/questions`, body)),
  update: (id, body) => data(api.put(`/questions/${id}`, body)),
  remove: (id) => data(api.delete(`/questions/${id}`)),
};
export const attemptApi = {
  start: (examId) => data(api.post(`/exams/${examId}/start`)),
  saveAnswers: (attemptId, answers) => data(api.put(`/attempts/${attemptId}/answers`, { answers })),
  submit: (attemptId, answers) => data(api.post(`/attempts/${attemptId}/submit`, { answers })),
};
export const resultApi = {
  list: (examId) => data(api.get('/results', { params: examId ? { examId } : {} })),
  get: (id) => data(api.get(`/results/${id}`)),
};
