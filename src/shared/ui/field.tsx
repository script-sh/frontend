'use client'

import type { ReactElement, ReactNode } from 'react'
import { cloneElement, isValidElement, useId } from 'react'

export type FieldProps = {
  label: string
  htmlFor?: string | undefined
  description?: string | undefined
  error?: string | undefined
  required?: boolean | undefined
  descriptionBelow?: boolean | undefined
  hideLabel?: boolean | undefined
  children: ReactNode
}

type InjectedControlProps = {
  id?: string
  required?: boolean
  invalid?: boolean
  'aria-invalid'?: 'true' | undefined
  'aria-describedby'?: string | undefined
  'aria-errormessage'?: string | undefined
}

export function Field({
  label,
  htmlFor,
  description,
  error,
  required = false,
  descriptionBelow = false,
  hideLabel = false,
  children,
}: FieldProps): ReactNode {
  const generatedId = useId()
  const controlId = htmlFor ?? generatedId
  const descriptionId = description ? `${controlId}-description` : undefined
  const errorId = error ? `${controlId}-error` : undefined
  const describedBy = [descriptionId, errorId].filter((value) => value !== undefined).join(' ')

  const injected: InjectedControlProps = {
    id: controlId,
    required,
    invalid: Boolean(error),
    'aria-invalid': error ? 'true' : undefined,
    'aria-describedby': describedBy.length > 0 ? describedBy : undefined,
    'aria-errormessage': errorId,
  }

  const control = isValidElement(children)
    ? cloneElement(children as ReactElement<InjectedControlProps>, injected)
    : children

  return (
    <div>
      <label
        htmlFor={controlId}
        className={
          hideLabel ? 'sr-only' : 'mb-1.5 block text-body-medium text-weight-medium text-fg-default'
        }
      >
        {label}
      </label>
      {description && !descriptionBelow ? (
        <p id={descriptionId} className="mb-1.5 text-body-small text-fg-subtle">
          {description}
        </p>
      ) : null}
      {control}
      {description && descriptionBelow ? (
        <p id={descriptionId} className="mt-1.5 text-body-small text-fg-subtle">
          {description}
        </p>
      ) : null}
      <p
        id={errorId}
        role={error ? 'alert' : undefined}
        className="mt-1 min-h-5 text-body-small text-fg-danger"
      >
        {error ?? ''}
      </p>
    </div>
  )
}
