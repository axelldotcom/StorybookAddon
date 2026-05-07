export type ResolvedClass = {
  className: string;
  value: string;
};

export type TailwindTheme = {
  colors:     ResolvedClass[];
  spacing:    ResolvedClass[];
  border:     ResolvedClass[];
  typography: ResolvedClass[];
  sizing:     ResolvedClass[];
  layout:     ResolvedClass[];
  effects:    ResolvedClass[];
};

export type ThemeCategory = keyof TailwindTheme;
