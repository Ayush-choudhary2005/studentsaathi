import * as React from "react";
import { cn } from "@/lib/utils";

interface FieldWrapperProps {
  id?: string;
  label?: string;
  error?: string;
  helperText?: string;
}

function FieldLabel({
  htmlFor,
  label,
}: {
  htmlFor?: string;
  label?: string;
}) {
  if (!label) return null;
  return (
    <label
      htmlFor={htmlFor}
      className="block text-sm font-medium text-slate-800"
    >
      {label}
    </label>
  );
}

function FieldFeedback({
  error,
  helperText,
}: {
  error?: string;
  helperText?: string;
}) {
  if (error) {
    return (
      <p role="alert" className="text-xs font-medium text-red-600">
        {error}
      </p>
    );
  }
  if (helperText) {
    return <p className="text-xs text-slate-500">{helperText}</p>;
  }
  return null;
}

const baseFieldClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement>,
    FieldWrapperProps {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, id, label, error, helperText, ...props }, ref) => {
    const generatedId = React.useId();
    const fieldId = id ?? generatedId;

    return (
      <div className="space-y-1.5">
        <FieldLabel htmlFor={fieldId} label={label} />
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={Boolean(error)}
          className={cn(
            baseFieldClass,
            error && "border-red-500 focus:border-red-600 focus:ring-red-600/20",
            className
          )}
          {...props}
        />
        <FieldFeedback error={error} helperText={helperText} />
      </div>
    );
  }
);
Input.displayName = "Input";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    FieldWrapperProps {}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, id, label, error, helperText, ...props }, ref) => {
    const generatedId = React.useId();
    const fieldId = id ?? generatedId;

    return (
      <div className="space-y-1.5">
        <FieldLabel htmlFor={fieldId} label={label} />
        <textarea
          ref={ref}
          id={fieldId}
          aria-invalid={Boolean(error)}
          className={cn(
            baseFieldClass,
            "min-h-24 resize-y",
            error && "border-red-500 focus:border-red-600 focus:ring-red-600/20",
            className
          )}
          {...props}
        />
        <FieldFeedback error={error} helperText={helperText} />
      </div>
    );
  }
);
Textarea.displayName = "Textarea";

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement>,
    FieldWrapperProps {}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, id, label, error, helperText, children, ...props }, ref) => {
    const generatedId = React.useId();
    const fieldId = id ?? generatedId;

    return (
      <div className="space-y-1.5">
        <FieldLabel htmlFor={fieldId} label={label} />
        <select
          ref={ref}
          id={fieldId}
          aria-invalid={Boolean(error)}
          className={cn(
            baseFieldClass,
            error && "border-red-500 focus:border-red-600 focus:ring-red-600/20",
            className
          )}
          {...props}
        >
          {children}
        </select>
        <FieldFeedback error={error} helperText={helperText} />
      </div>
    );
  }
);
Select.displayName = "Select";
