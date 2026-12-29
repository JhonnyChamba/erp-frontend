export interface ResetPasswordValidationInput {
  token: string
  password: string
  confirmPassword: string
}

export function validateResetPasswordForm(input: ResetPasswordValidationInput): string | null {
  if (!String(input.token || '').trim()) {
    return 'El enlace o token de recuperación es inválido.'
  }
  if (!input.password || input.password.length < 8) {
    return 'La contraseña debe tener al menos 8 caracteres.'
  }
  if (input.password.length > 128) {
    return 'La contraseña no puede superar los 128 caracteres.'
  }
  if (input.password !== input.confirmPassword) {
    return 'Las contraseñas no coinciden.'
  }
  return null
}
