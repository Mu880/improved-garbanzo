import axios from 'axios';

// baseURL 留空时走相对路径，开发期经 vite 代理转发到后端
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '',
  timeout: 60_000,
});
