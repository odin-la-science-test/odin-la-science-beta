import { useState } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff } from 'lucide-react';

import { Input, Label } from '@/components/ui';
import { cn } from '@/lib/utils';

interface AuthInputFieldProps {
  id: string;
  label: string;
  register: UseFormRegisterReturn;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  className?: string;
  labelClassName?: string;
  error?: string;
  errorClassName?: string;
}

export function AuthInputField({
  id,
  label,
  register,
  type = 'text',
  placeholder,
  autoComplete,
  className,
  labelClassName,
  error,
  errorClassName,
}: Readonly<AuthInputFieldProps>) {
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);
  const isPasswordField = type === 'password';
  const resolvedType = isPasswordField && showPassword ? 'text' : type;

  return (
    <div className={cn('space-y-2', className)}>
      <Label htmlFor={id} className={cn('text-sm', labelClassName)}>
        {label}
      </Label>
      <div className="relative">
        <Input
          id={id}
          type={resolvedType}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-describedby={error ? `${id}-error` : undefined}
          aria-invalid={!!error}
          className={isPasswordField ? 'pr-10' : undefined}
          {...register}
        />
        {isPasswordField && (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground transition-colors hover:text-foreground"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className={cn('text-xs text-destructive', errorClassName)}
        >
          {error}
        </p>
      )}
    </div>
  );
}
