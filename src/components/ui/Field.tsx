import { ComponentProps, ComponentRef, forwardRef } from 'react';
import { Input, Label, Paragraph, YStack } from 'tamagui';

type InputProps = ComponentProps<typeof Input>;
export type FieldRef = ComponentRef<typeof Input>;

interface FieldProps extends InputProps {
  label: string;
  hint?: string;
  error?: string | null;
}

/** Labelled input with optional hint/error, so every form lines up the same way. */
export const Field = forwardRef<FieldRef, FieldProps>(function Field({ label, hint, error, id, ...inputProps }, ref) {
  const inputId = id ?? label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return (
    <YStack gap="$1.5" flex={inputProps.flex}>
      <Label htmlFor={inputId} size="$3" color="$color10" lineHeight="$3">
        {label}
      </Label>
      <Input
        ref={ref}
        id={inputId}
        size="$4"
        borderColor={error ? '$red8' : '$borderColor'}
        backgroundColor="$background"
        {...inputProps}
        flex={undefined}
      />
      {error ? (
        <Paragraph size="$2" color="$red10">
          {error}
        </Paragraph>
      ) : hint ? (
        <Paragraph size="$2" color="$color10">
          {hint}
        </Paragraph>
      ) : null}
    </YStack>
  );
});
