import { request, useMock } from './request'

function payload(data) {
  if (useMock) return data
  const form = new FormData()
  const { file, ...fields } = data
  if (file) form.append('file', file)
  form.append('metadata', new Blob([JSON.stringify(fields)], { type: 'application/json' }))
  return form
}

export const listWallpapers = (params) => request('get', '/wallpapers', null, params)
export const getWallpaper = (id) => request('get', '/wallpapers/' + id)
export const createWallpaper = (data) => request('post', '/wallpapers', payload(data))
export const updateWallpaper = (id, data) => request('put', '/wallpapers/' + id, payload(data))
export const deleteWallpaper = (id) => request('delete', '/wallpapers/' + id)
export const favorite = (id) => request('post', '/wallpapers/' + id + '/favorite')
export const unfavorite = (id) => request('delete', '/wallpapers/' + id + '/favorite')
export const download = (id) => request('post', '/wallpapers/' + id + '/download')
export const listComments = (id, params) => request('get', '/wallpapers/' + id + '/comments', null, params)
export const addComment = (id, data) => request('post', '/wallpapers/' + id + '/comments', typeof data === 'string' ? { content: data } : data)
export const deleteComment = (id, commentId) => request('delete', '/wallpapers/' + id + '/comments/' + commentId)
export const reportComment = (id, commentId, data) => request('post', '/wallpapers/' + id + '/comments/' + commentId + '/report', data)
