/** Misma regla que el backend: minimo 8 caracteres, con letras y numeros. */
export function errorContrasena(contrasena: string): string | null {
  if (contrasena.length < 8 || contrasena.length > 72 || !/[A-Za-z]/.test(contrasena) || !/\d/.test(contrasena)) {
    return 'La contraseña debe tener al menos 8 caracteres, con letras y números'
  }
  return null
}

/** Deja solo los digitos de un codigo de 6 digitos escrito o pegado ("123 456" -> "123456"). */
export function limpiarCodigo(texto: string): string {
  return texto.replace(/\D/g, '').slice(0, 6)
}
