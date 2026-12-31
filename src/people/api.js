import { PRACTICE } from '../lib/backend.js'
import { hostInvoke } from '../host/session.js'
export const MOCK = PRACTICE
export const people = async (action, body = {}) => (PRACTICE ? (await import('./mock.js')).people(action, body) : hostInvoke('people', { action, ...body }))
