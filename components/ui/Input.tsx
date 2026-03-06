import React from 'react';
import { TextInput, TextInputProps, View, Text } from 'react-native';
import { cn } from '../../utils/cn';

export interface InputProps extends TextInputProps {
    label?: string;
    error?: string;
}

const Input = React.forwardRef<TextInput, InputProps>(
    ({ className, label, error, ...props }, ref) => {
        return (
            <View className="w-full mb-4">
                {label && (
                    <Text className="text-gray-400 text-sm mb-2 font-medium">
                        {label}
                    </Text>
                )}
                <TextInput
                    ref={ref}
                    placeholderTextColor="#666666" // muted-foreground equivalent
                    className={cn(
                        "h-14 w-full rounded-md border border-gray-700 bg-[#1A1A1A] px-4 text-base text-[#E0E0E0] focus:border-gray-500", // metallic.black and silver.light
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
