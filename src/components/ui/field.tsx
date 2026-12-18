import { Field as BaseField } from '@base-ui/react/field';
import type { ComponentPropsWithoutRef } from 'react';
import { mergeBaseClass } from '@/lib/cn';

export function FieldRoot({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof BaseField.Root>) {
  return (
    <BaseField.Root className={mergeBaseClass('flex flex-col gap-1.5', className)} {...props} />
  );
}

export function FieldLabel({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof BaseField.Label>) {
  return (
    <BaseField.Label
      className={mergeBaseClass('text-xs font-medium text-[var(--text-secondary)]', className)}
      {...props}
    />
  );
}

export function FieldError({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof BaseField.Error>) {
  return (
    <BaseField.Error
      className={mergeBaseClass('text-xs font-medium text-red-600 dark:text-red-400', className)}
      {...props}
    />
  );
}
