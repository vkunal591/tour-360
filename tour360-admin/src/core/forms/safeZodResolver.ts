import type { FieldError, FieldValues, Resolver } from 'react-hook-form';

interface SafeParseIssue {
  path: ReadonlyArray<PropertyKey>;
  message: string;
}

interface SafeParseSchema {
  safeParseAsync: (data: unknown) => Promise<
    | { success: true; data: unknown }
    | { success: false; error: { issues: SafeParseIssue[] } }
  >;
}

export function safeZodResolver<TFieldValues extends FieldValues = FieldValues>(
  schema: SafeParseSchema,
): Resolver<TFieldValues> {
  return async (values) => {
    const result = await schema.safeParseAsync(values);
    if (result.success) {
      return { values: result.data as TFieldValues, errors: {} };
    }

    const errors: Record<string, FieldError> = {};
    for (const issue of result.error.issues) {
      const key = issue.path.map(String).join('.');
      if (key && !errors[key]) {
        errors[key] = { type: 'validation', message: issue.message };
      }
    }
    return {
      values: {} as Record<string, never>,
      errors: errors as any,
    };
  };
}
