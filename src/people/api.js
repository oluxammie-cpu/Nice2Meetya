import { PRACTICE, invoke } from '../lib/backend.js'
export const MOCK = PRACTICE
export const people = async (action, body = {}) => (PRACTICE ? (await import('./mock.js')).people(action, body) : invoke('people', { action, ...body }))
