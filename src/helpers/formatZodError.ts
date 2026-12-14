import type { ZodError } from 'zod';

const fieldLabel = (path: PropertyKey[]) => `"${path.map(String).join('.')}"`;

export default function formatZodError(error: ZodError): string {
  return error.issues
    .flatMap(issue => {
      if (issue.code === 'unrecognized_keys') {
        return issue.keys.map(key => `${fieldLabel([...issue.path, key])} is not allowed`);
      }
      return issue.path.length ? `${fieldLabel(issue.path)} ${issue.message}` : issue.message;
    })
    .join(', ');
}
