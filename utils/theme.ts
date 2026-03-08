export const Colors = {
    light: {
        background: '#FFFFFF',
        surface: '#F4F4F5',
        surfaceHover: '#E4E4E7',
        textPrimary: '#000000',
        textSecondary: '#71717A',
        textMuted: '#A1A1AA',
        border: '#E4E4E7',
        borderShadow: '#E5E7EB',
        primary: '#7DD3FC',
        accent: '#2563EB',
        accentForeground: '#FFFFFF',
        navBg: '#F8F8F8',
        navBorder: '#E5E5E5',
    },
    dark: {
        background: '#1A1A1A',
        surface: '#2D2D2D',
        surfaceHover: '#3D3D3D',
        textPrimary: '#FFFFFF',
        textSecondary: '#D4D4D8',
        textMuted: '#A1A1AA',
        border: '#3F3F46',
        borderShadow: '#404040',
        primary: '#7DD3FC',
        accent: '#3B82F6',
        accentForeground: '#FFFFFF',
        navBg: '#1A1A1A',
        navBorder: '#333333',
    }
};

export type ThemeColors = typeof Colors.light;
