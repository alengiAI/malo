import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextProps,
} from 'react-native';

import { strings } from '@/strings/en';
import { colors } from '@/theme/tokens';

export type IconName = ComponentProps<typeof Ionicons>['name'];

const variants = {
  display: 'font-bold text-display text-text',
  title: 'font-bold text-title text-text',
  subtitle: 'font-bold text-subtitle text-text',
  strong: 'font-semibold text-body text-text',
  body: 'font-regular text-body text-text',
  muted: 'font-regular text-label text-text-muted',
  label: 'font-semibold text-label text-text',
  caption: 'font-medium text-caption text-text-muted',
  error: 'font-medium text-label text-danger',
};

type TxtProps = TextProps & { variant?: keyof typeof variants };

/** All text goes through here, so size, weight and font stay consistent. */
export function Txt({ variant = 'body', className = '', ...props }: TxtProps) {
  const heading = variant === 'display' || variant === 'title' || variant === 'subtitle';
  return (
    <Text
      accessibilityRole={heading ? 'header' : undefined}
      className={`${variants[variant]} ${className}`}
      {...props}
    />
  );
}

const buttons = {
  primary: { box: 'bg-primary active:bg-primary-dark', text: 'text-on-primary' },
  secondary: { box: 'bg-primary-soft active:opacity-70', text: 'text-primary' },
  outline: { box: 'border border-border bg-background active:bg-surface', text: 'text-text' },
  plain: { box: 'active:opacity-60', text: 'text-text-muted' },
  danger: { box: 'active:opacity-60', text: 'text-danger' },
};

type ButtonProps = {
  title: string;
  onPress: () => void;
  kind?: keyof typeof buttons;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
};

export function Button({
  title,
  onPress,
  kind = 'primary',
  icon,
  loading = false,
  disabled = false,
  className = '',
}: ButtonProps) {
  const style = buttons[kind];
  const off = disabled || loading;
  const tint = kind === 'primary' ? colors['on-primary'] : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: off, busy: loading }}
      disabled={off}
      onPress={onPress}
      className={`min-h-[50px] flex-row items-center justify-center gap-sm rounded-md px-lg ${style.box} ${off ? 'opacity-50' : ''} ${className}`}
    >
      {loading ? (
        <ActivityIndicator color={tint} />
      ) : (
        icon && <Ionicons name={icon} size={18} color={kind === 'outline' ? colors.text : tint} />
      )}
      <Txt variant="strong" className={style.text}>
        {title}
      </Txt>
    </Pressable>
  );
}

type ChipProps = { label: string; selected: boolean; onPress: () => void };

export function Chip({ label, selected, onPress }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={4}
      className={`min-h-[40px] justify-center rounded-full border px-md ${selected ? 'border-primary bg-primary' : 'border-border bg-background'}`}
    >
      <Txt variant="label" className={selected ? 'text-on-primary' : 'text-text'}>
        {label}
      </Txt>
    </Pressable>
  );
}

type IconButtonProps = {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  disabled?: boolean;
};

/** Round button that stays readable on top of a photo. */
export function IconButton({ icon, label, onPress, color, disabled }: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      className={`h-[40px] w-[40px] items-center justify-center rounded-full bg-background ${disabled ? 'opacity-40' : 'active:opacity-70'}`}
    >
      <Ionicons name={icon} size={21} color={color ?? colors.text} />
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View className="gap-xs">
      <Txt variant="label">{label}</Txt>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors['text-muted']}
        className="min-h-[52px] rounded-md border border-border bg-background px-md font-regular text-[16px] text-text focus:border-primary"
        {...props}
      />
    </View>
  );
}

type MessageProps = { icon: IconName; title: string; body?: string; children?: ReactNode };

/** Empty, error and signed-out states. */
export function Message({ icon, title, body, children }: MessageProps) {
  return (
    <View className="items-center gap-sm px-lg py-2xl">
      <View className="mb-sm h-[72px] w-[72px] items-center justify-center rounded-full bg-primary-soft">
        <Ionicons name={icon} size={32} color={colors.primary} />
      </View>
      <Txt variant="subtitle" className="text-center">
        {title}
      </Txt>
      {body && (
        <Txt variant="muted" className="text-center">
          {body}
        </Txt>
      )}
      {children && <View className="mt-md self-stretch">{children}</View>}
    </View>
  );
}

export function ErrorMessage({ onRetry }: { onRetry: () => void }) {
  return (
    <Message
      icon="cloud-offline-outline"
      title={strings.common.errorTitle}
      body={strings.common.errorBody}
    >
      <Button title={strings.common.retry} kind="secondary" onPress={onRetry} />
    </Message>
  );
}

export const Loading = () => (
  <View className="items-center py-2xl">
    <ActivityIndicator size="large" color={colors.primary} />
  </View>
);
