import 'expo-sqlite/localStorage/install';

import * as SystemUI from 'expo-system-ui';
import { vars } from 'nativewind';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { Appearance, useColorScheme, View } from 'react-native';

import { cssVariables, themes, type Theme } from './tokens';

export type Look = 'light' | 'dark' | 'system';

const KEY = 'malo.look';

function savedLook(): Look {
  const look = localStorage.getItem(KEY);
  return look === 'light' || look === 'dark' ? look : 'system';
}

/** Tells the phone too, so its own parts match: tab bar, keyboard, dialogs and blur. */
const tellPhone = (look: Look) => Appearance.setColorScheme(look === 'system' ? 'auto' : look);

// Before the first screen is drawn, so the app never flashes in the wrong look.
if (savedLook() !== 'system') tellPhone(savedLook());

type Value = Theme & { scheme: 'light' | 'dark'; look: Look; setLook: (look: Look) => void };

const ThemeContext = createContext<Value>({
  ...themes.light,
  scheme: 'light',
  look: 'system',
  setLook: () => {},
});

const variables = {
  light: vars(cssVariables(themes.light)),
  dark: vars(cssVariables(themes.dark)),
};

export function LookProvider({ children }: { children: ReactNode }) {
  const [look, choose] = useState(savedLook);
  const phone = useColorScheme();
  const scheme = look === 'system' ? (phone === 'dark' ? 'dark' : 'light') : look;
  const theme = themes[scheme];

  // Seen for a moment behind the app, for example while the keyboard opens.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.colors.background);
  }, [theme]);

  function setLook(next: Look) {
    localStorage.setItem(KEY, next);
    tellPhone(next);
    choose(next);
  }

  return (
    <ThemeContext value={{ ...theme, scheme, look, setLook }}>
      <View className="flex-1" style={variables[scheme]}>
        {children}
      </View>
    </ThemeContext>
  );
}

/** Colors and shadows of the look in use. Class names follow it by themselves. */
export const useTheme = () => use(ThemeContext);
