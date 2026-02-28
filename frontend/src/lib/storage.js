const AUTH_KEY = 'medguide_auth'
const PROFILE_KEY = 'medguide_profile'

export function getAuth() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEY))
  } catch {
    return null
  }
}

export function setAuth(auth) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(auth))
}

export function clearAuth() {
  localStorage.removeItem(AUTH_KEY)
}

const defaultProfile = {
  age: '',
  bmi: null,
  cholesterol: null,
  predictions: {},
}

export function getProfile() {
  try {
    const raw = JSON.parse(localStorage.getItem(PROFILE_KEY))
    return { ...defaultProfile, ...(raw || {}) }
  } catch {
    return { ...defaultProfile }
  }
}

export function updateProfile(partial) {
  const current = getProfile()
  const next = { ...current, ...partial }
  localStorage.setItem(PROFILE_KEY, JSON.stringify(next))
  return next
}

export function setPrediction(modelKey, data) {
  const current = getProfile()
  const next = {
    ...current,
    predictions: {
      ...current.predictions,
      [modelKey]: data,
    },
  }
  localStorage.setItem(PROFILE_KEY, JSON.stringify(next))
  return next
}
