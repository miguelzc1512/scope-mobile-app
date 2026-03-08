import React from 'react';
import { TextInput, TextInputProps, View, Text } from 'react-native';
import { cn } from '../../utils/cn';
import { useTheme } from '../../context/ThemeContext';

export interface InputProps extends TextInputProps {
    label?: string;
    error?: string;
}

const Input = React.forwardRef<TextInput, InputProps>(
    ({ className, label, error, style, ...props }, ref) => {
        const { colors, isDark } = useTheme();

        return (
            <View className="w-full mb-4">
                {label && (
                    <Text style={{ color: colors.textSecondary }} className="text-sm mb-2 font-medium">
                        {label}
                    </Text>
                )}
                <TextInput
                    ref={ref}
                    placeholderTextColor={isDark ? "#666666" : "#A1A1AA"}
                    style={[
                        {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                            color: colors.textPrimary,
                            textAlignVertical: 'center',
                            includeFontPadding: false, // Helps with vertical centering on Android
                        },
                        style
                    ]}
                    className={cn(
                        "h-14 w-full rounded-xl border px-4 text-lg",
                        error && "border-red-500",
                        className
                    )}
                    {...props}
                />
                {error && (
                    <Text className="text-red-500 text-xs mt-1">
                        {error}
                    </Text>
                )}
            </View>
        );
    }
);

Input.displayName = "Input";

export { Input };
