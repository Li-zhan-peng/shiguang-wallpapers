import { request } from './request'

export const profile = (data) => request('put', '/user/profile', data)
export const password = (data) => request('put', '/user/password', data)
export const works = () => request('get', '/user/works')
export const favorites = () => request('get', '/user/favorites')
export const downloads = () => request('get', '/user/downloads')
export const notifications = () => request('get', '/user/notifications')
export const markNotificationsRead = () => request('put', '/user/notifications/read')
