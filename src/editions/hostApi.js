import { PRACTICE } from '../lib/backend.js'
import { hostInvoke } from '../host/session.js'
import { practice } from './api.js' // apart from the guest calls, so guests never download the sign-in code
export const editions = (action, body = {}) => (PRACTICE ? practice('host', { action, ...body }) : hostInvoke('editions', { action, ...body }))
