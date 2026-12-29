import { useId, type InputHTMLAttributes } from 'react'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  etiqueta: string
  error?: string
  ayuda?: string
}

export function Campo({ etiqueta, error, ayuda, className, ...input }: Props) {
  const id = useId()
  const idAyuda = `${id}-ayuda`
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || ayuda ? idAyuda : undefined}
        className={className}
        {...input}
      />
      {error ? (
        <span id={idAyuda} className="error-campo">
          {error}
        </span>
      ) : (
        ayuda && (
          <span id={idAyuda} className="ayuda">
            {ayuda}
          </span>
        )
      )}
    </div>
  )
}
