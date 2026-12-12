export function validarCedulaEcuador(cedula: string): boolean {
  if (!cedula || !/^\d{10}$/.test(cedula.trim())) return false
  const prov = parseInt(cedula.substring(0, 2), 10)
  if (!((prov >= 1 && prov <= 24) || prov === 30)) return false
  if (parseInt(cedula.charAt(2), 10) >= 6) return false

  const coef = [2, 1, 2, 1, 2, 1, 2, 1, 2]
  let sum = 0
  for (let i = 0; i < 9; i++) {
    let p = parseInt(cedula.charAt(i), 10) * (coef[i] ?? 1)
    if (p >= 10) p -= 9
    sum += p
  }
  const digitoVerificador = sum % 10 === 0 ? 0 : 10 - (sum % 10)
  return digitoVerificador === parseInt(cedula.charAt(9), 10)
}

export function validarRucEcuador(ruc: string): boolean {
  if (!ruc || !/^\d{13}$/.test(ruc.trim())) return false
  const prov = parseInt(ruc.substring(0, 2), 10)
  if (!((prov >= 1 && prov <= 24) || prov === 30)) return false

  const tercerDigito = parseInt(ruc.charAt(2), 10)

  if (tercerDigito < 6) {
    return ruc.substring(10) !== '000' && validarCedulaEcuador(ruc.substring(0, 10))
  }

  if (tercerDigito === 9) {
    if (ruc.substring(10) === '000') return false
    const coef = [4, 3, 2, 7, 6, 5, 4, 3, 2]
    let sum = 0
    for (let i = 0; i < 9; i++) {
      sum += parseInt(ruc.charAt(i), 10) * (coef[i] ?? 1)
    }
    const mod = sum % 11
    const digitoVerificador = mod === 0 ? 0 : 11 - mod
    return digitoVerificador === parseInt(ruc.charAt(9), 10)
  }

  if (tercerDigito === 6) {
    if (ruc.substring(9) === '0000') return false
    const coef = [3, 2, 7, 6, 5, 4, 3, 2]
    let sum = 0
    for (let i = 0; i < 8; i++) {
      sum += parseInt(ruc.charAt(i), 10) * (coef[i] ?? 1)
    }
    const mod = sum % 11
    const digitoVerificador = mod === 0 ? 0 : 11 - mod
    return digitoVerificador === parseInt(ruc.charAt(8), 10)
  }

  return false
}

export function sanitizeEcuadorDocInput(value: string, docType: string): string {
  if (docType === '05') return value.replace(/\D/g, '').slice(0, 10)
  if (docType === '04' || docType === '07') return value.replace(/\D/g, '').slice(0, 13)
  return value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20).toUpperCase()
}

export function getEcuadorDocTypeLabel(code: string): string {
  switch (code) {
    case '04':
      return 'RUC'
    case '05':
      return 'Cédula'
    case '06':
      return 'Pasaporte'
    case '07':
      return 'Consumidor Final'
    default:
      return code || 'Otro'
  }
}
