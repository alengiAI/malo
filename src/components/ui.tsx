import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useEffect, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import {
  ActivityIndicator,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { haptics } from '@/lib/haptics';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';
import { colorNames } from '@/theme/tokens';

import { Icon, type IconName } from './icon';
import { PressableScale } from './pressable-scale';

const variants = {
  display: { type: 'font-heading text-display', color: 'text-text' },
  title: { type: 'font-heading text-title', color: 'text-text' },
  subtitle: { type: 'font-heading text-subtitle', color: 'text-text' },
  strong: { type: 'font-semibold text-body', color: 'text-text' },
  body: { type: 'font-regular text-body', color: 'text-text' },
  muted: { type: 'font-regular text-label', color: 'text-text-muted' },
  label: { type: 'font-semibold text-label', color: 'text-text' },
  caption: { type: 'font-medium text-caption', color: 'text-text-muted' },
  error: { type: 'font-medium text-label', color: 'text-danger' },
};

/** When two color classes are present, the order in the stylesheet decides, so only send one. */
const COLOR_CLASS = new RegExp(`(^|\\s)text-(${colorNames.join('|')})(\\s|$)`);

type TxtProps = TextProps & { variant?: keyof typeof variants };

/** All text goes through here, so size, weight and font stay consistent. */
export function Txt({ variant = 'body', className = '', ...props }: TxtProps) {
  const heading = variant === 'display' || variant === 'title' || variant === 'subtitle';
  const { type, color } = variants[variant];
  return (
    <Text
      accessibilityRole={heading ? 'header' : undefined}
      maxFontSizeMultiplier={1.4}
      className={`${type} ${COLOR_CLASS.test(className) ? '' : color} ${className}`}
      {...props}
    />
  );
}

const buttons = {
  primary: { box: 'bg-primary', text: 'text-on-primary' },
  outline: { box: 'bg-surface', text: 'text-text' },
  plain: { box: '', text: 'text-text-muted' },
  danger: { box: '', text: 'text-danger' },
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
  const { colors, statusColors } = useTheme();
  const { box, text } = buttons[kind];
  const tint = {
    primary: colors['on-primary'],
    outline: colors.text,
    plain: colors['text-muted'],
    danger: statusColors.danger.text,
  }[kind];
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      className={`h-[56px] flex-row items-center justify-center gap-sm rounded-full px-lg ${disabled ? 'bg-border' : box} ${className}`}
    >
      {loading ? (
        <ActivityIndicator color={tint} />
      ) : (
        <>
          {icon && <Icon name={icon} size={20} color={disabled ? colors['text-muted'] : tint} />}
          <Txt variant="strong" numberOfLines={1} className={disabled ? 'text-text-muted' : text}>
            {title}
          </Txt>
        </>
      )}
    </PressableScale>
  );
}

type ChipProps = { label: string; selected: boolean; onPress: () => void };

export function Chip({ label, selected, onPress }: ChipProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={() => {
        haptics.select();
        onPress();
      }}
      className={`h-[44px] justify-center rounded-full px-[18px] ${selected ? 'bg-primary' : 'bg-surface'}`}
    >
      <Txt variant="label" className={selected ? 'text-on-primary' : 'text-text'}>
        {label}
      </Txt>
    </PressableScale>
  );
}

type IconButtonProps = {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  filled?: boolean;
  disabled?: boolean;
  /** Glass sits on photos and maps, flat sits on a plain page. */
  look?: 'glass' | 'flat';
};

const circle: ViewStyle = {
  width: 44,
  height: 44,
  borderRadius: 22,
  alignItems: 'center',
  justifyContent: 'center',
};
const hasGlass = isLiquidGlassAvailable();

export function IconButton({
  icon,
  label,
  onPress,
  color,
  filled = false,
  disabled = false,
  look = 'flat',
}: IconButtonProps) {
  const { colors, shadows, scheme } = useTheme();
  const glyph = <Icon name={icon} size={21} color={color} fill={filled ? color : 'none'} />;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      hitSlop={4}
      scaleTo={0.88}
      style={disabled ? { opacity: 0.35 } : undefined}
    >
      {look === 'glass' && hasGlass ? (
        <GlassView
          style={circle}
          glassEffectStyle="regular"
          colorScheme={scheme}
          tintColor={colors.glass}
        >
          {glyph}
        </GlassView>
      ) : (
        <View
          style={[
            circle,
            look === 'glass'
              ? { backgroundColor: colors.card, boxShadow: shadows.card }
              : { backgroundColor: colors.surface },
          ]}
        >
          {glyph}
        </View>
      )}
    </PressableScale>
  );
}

type SegmentedProps<T extends string | number> = {
  options: { value: T; label: string; icon?: IconName }[];
  value: T;
  onChange: (value: T) => void;
  /** Shorter, for the top of a page. */
  compact?: boolean;
};

/** A row of choices with a thumb that slides to the selected one. */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  compact = false,
}: SegmentedProps<T>) {
  const { colors, shadows } = useTheme();
  const [width, setWidth] = useState(0);
  const step = width / options.length;
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const thumb = useAnimatedStyle(() => ({
    transform: [
      { translateX: withSpring(index * step, { damping: 22, stiffness: 260, mass: 0.7 }) },
    ],
  }));

  return (
    <View className={`rounded-full bg-surface ${compact ? 'p-[3px]' : 'p-[4px]'}`}>
      <View className="flex-row" onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 && (
          <Animated.View
            style={[
              {
                position: 'absolute',
                width: step,
                height: '100%',
                borderRadius: 999,
                backgroundColor: colors.thumb,
                boxShadow: shadows.card,
              },
              thumb,
            ]}
          />
        )}
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <PressableScale
              key={option.value}
              accessibilityRole="button"
              accessibilityLabel={option.label}
              accessibilityState={{ selected }}
              onPress={() => {
                haptics.select();
                onChange(option.value);
              }}
              className={`flex-1 flex-row items-center justify-center ${compact ? 'h-[36px] gap-[6px]' : 'h-[44px] gap-sm'}`}
              hitSlop={compact ? 6 : 0}
            >
              {option.icon && (
                <Icon
                  name={option.icon}
                  size={compact ? 16 : 19}
                  color={selected ? colors.tint : colors['text-muted']}
                />
              )}
              <Txt variant="label" className={selected ? 'text-text' : 'text-text-muted'}>
                {option.label}
              </Txt>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

type StepperProps = {
  label: string;
  note?: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  fewer: string;
  more: string;
};

export function Stepper({ label, note, value, min, max, onChange, fewer, more }: StepperProps) {
  return (
    <View className="flex-row items-center justify-between">
      <View className="flex-1">
        <Txt variant="strong">{label}</Txt>
        {note && <Txt variant="muted">{note}</Txt>}
      </View>
      <View className="flex-row items-center gap-sm">
        <IconButton
          icon="minus"
          label={fewer}
          disabled={value <= min}
          onPress={() => onChange(value - 1)}
        />
        <Txt variant="subtitle" accessibilityRole="text" className="w-[40px] text-center">
          {value}
        </Txt>
        <IconButton
          icon="plus"
          label={more}
          disabled={value >= max}
          onPress={() => onChange(value + 1)}
        />
      </View>
    </View>
  );
}

export type Input = ComponentRef<typeof TextInput>;
type FieldProps = TextInputProps & { label: string; ref?: Ref<Input> };

export function Field({ label, ...props }: FieldProps) {
  const { colors } = useTheme();
  return (
    <View className="gap-sm">
      <Txt variant="label">{label}</Txt>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors['text-muted']}
        selectionColor={colors.primary}
        textAlignVertical={props.multiline ? 'top' : 'center'}
        className={`rounded-md border-2 border-surface bg-surface px-md font-medium text-text focus:border-tint focus:bg-background ${props.multiline ? 'h-[132px] py-[14px] text-body' : 'h-[60px] text-[18px]'}`}
        {...props}
      />
    </View>
  );
}

type PasswordProps = Pick<
  FieldProps,
  'ref' | 'value' | 'onChangeText' | 'returnKeyType' | 'onSubmitEditing'
> & {
  label: string;
  /** Lets Android offer to make up and remember a new password. */
  isNew: boolean;
};

export function PasswordField({ isNew, ...props }: PasswordProps) {
  const [shown, setShown] = useState(false);
  return (
    <View>
      <Field
        {...props}
        secureTextEntry={!shown}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={isNew ? 'new-password' : 'current-password'}
        // Not 'newPassword': iOS then covers the field with its own suggestion and hides the dots.
        textContentType="password"
        placeholder="••••••••"
        // Supabase reads no more than 72 characters of a password.
        maxLength={72}
        style={{ paddingRight: 60 }}
      />
      <View className="absolute bottom-[8px] right-[8px]">
        <IconButton
          icon={shown ? 'hide' : 'show'}
          label={shown ? strings.signIn.hidePassword : strings.signIn.showPassword}
          onPress={() => setShown(!shown)}
        />
      </View>
    </View>
  );
}

/** Grey shape that breathes while the real content loads. */
export function Skeleton({ style }: { style: ViewStyle }) {
  const { colors } = useTheme();
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.set(withRepeat(withTiming(0.45, { duration: 750 }), -1, true));
  }, [opacity]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <Animated.View
      style={[{ backgroundColor: colors.border, borderRadius: 12 }, style, animated]}
    />
  );
}

export const Loading = () => (
  <View accessibilityLabel={strings.common.loading} className="gap-md">
    <Skeleton style={{ height: 180, borderRadius: 24 }} />
    <Skeleton style={{ height: 22, width: '70%' }} />
    <Skeleton style={{ height: 18, width: '45%' }} />
  </View>
);

type MessageProps = { icon: IconName; title: string; body?: string; children?: ReactNode };

/** Errors and empty results. Aligned left, like the rest of the page. */
export function Message({ icon, title, body, children }: MessageProps) {
  const { colors } = useTheme();
  return (
    <View className="gap-sm py-xl">
      <Icon name={icon} size={32} color={colors.tint} />
      <Txt variant="subtitle" className="mt-sm">
        {title}
      </Txt>
      {body && <Txt variant="muted">{body}</Txt>}
      {children && <View className="mt-md flex-row">{children}</View>}
    </View>
  );
}

export const ErrorMessage = ({ onRetry }: { onRetry: () => void }) => (
  <Message icon="offline" title={strings.common.errorTitle} body={strings.common.errorBody}>
    <Button title={strings.common.retry} onPress={onRetry} />
  </Message>
);
