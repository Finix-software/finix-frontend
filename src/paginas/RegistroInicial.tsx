import { Link } from 'react-router'
import { Alerta } from '../componentes/Alerta'
import { FormularioCuenta } from '../componentes/FormularioCuenta'
import { LayoutAcceso } from '../componentes/LayoutAcceso'
import { useAuth } from '../contexto/useAuth'

/** Crea la primera cuenta (administradora) con el codigo inicial. Deja de funcionar despues. */
export function RegistroInicial() {
  const { registrarInicial } = useAuth()

  return (
    <LayoutAcceso
      titulo="Cuenta administradora"
      subtitulo="Crea la primera cuenta de Finix."
      pie={
        <Link to="/ingresar" style={{ color: 'var(--lime-cream)' }}>
          Volver a iniciar sesión
        </Link>
      }
    >
      <FormularioCuenta
        etiquetaCodigo="Código inicial"
        ayudaCodigo="El valor de FINIX_CODIGO_INICIAL configurado en el servidor."
        campoCodigo="codigoInicial"
        enviar={(d) => registrarInicial({ nombre: d.nombre, correo: d.correo, contrasena: d.contrasena, codigoInicial: d.codigo })}
        antes={
          <Alerta tipo="aviso">
            Esta página solo sirve una vez. Desde esta cuenta podrás generar enlaces de invitación para los demás.
          </Alerta>
        }
      />
    </LayoutAcceso>
  )
}
