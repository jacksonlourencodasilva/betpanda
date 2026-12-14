import type { FieldErrors, FieldErrorsImpl, FieldPath, FieldValues, Merge } from "react-hook-form";

export const InputError = <T extends FieldValues>(props: { name: FieldPath<T>; errors: FieldErrors<T>; invalidText?: string }) => {
  const name = props.name;
  const errors = props.errors;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let error: any;
  if (name.startsWith("attributes.") && errors.attributes) {
    const attributeName = name.replaceAll("attributes.", "");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const errorsAttributes = errors.attributes as keyof FieldErrors | Merge<FieldErrors, FieldErrorsImpl<any>>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    error = errorsAttributes[attributeName as any];
  } else {
    error = errors[name];
  }
  if (error.message) {
    return <span className="help-block input-error">{error.message}</span>;
  } else {
    return <span className="help-block input-error">{props.invalidText}</span>;
  }
};
