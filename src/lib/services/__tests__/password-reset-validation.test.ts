import { describe, expect, it } from 'vitest'
import { validateResetPasswordForm } from '../password-reset-validation'

describe('password-reset-validation', () => {
  it('rechaza token vacío', () => {
    expect(
      validateResetPasswordForm({
        token: '   ',
        password: 'Password123',
        confirmPassword: 'Password123',
      }),
    ).toBe('El enlace o token de recuperación es inválido.')
  })

  it('rechaza contraseña menor a 8 caracteres o mayor a 128', () => {
    expect(
      validateResetPasswordForm({
        token: 'abc',
        password: '1234567',
        confirmPassword: '1234567',
      }),
    ).toBe('La contraseña debe tener al menos 8 caracteres.')

    expect(
      validateResetPasswordForm({
        token: 'abc',
        password: 'a'.repeat(129),
        confirmPassword: 'a'.repeat(129),
      }),
    ).toBe('La contraseña no puede superar los 128 caracteres.')
  })

  it('rechaza contraseñas que no coinciden y acepta válidas', () => {
    expect(
      validateResetPasswordForm({
        token: 'abc',
        password: 'Password123',
        confirmPassword: 'Password456',
      }),
    ).toBe('Las contraseñas no coinciden.')

    expect(
      validateResetPasswordForm({
        token: 'abc',
        password: 'Password123',
        confirmPassword: 'Password123',
      }),
    ).toBeNull()
  })
})
