import React from 'react';
import { View, Text, ViewProps } from 'react-native';
import { cn } from '../../utils/cn';

import { useTheme } from '../../context/ThemeContext';

interface CardProps extends ViewProps {
    className?: string;
}

const Card = React.forwardRef<View, CardProps>(({ className, style, ...props }, ref) => {
    const { colors } = useTheme();
    return (
        <View
            ref={ref}
            style={[{ backgroundColor: colors.surface, borderColor: colors.border }, style]}
            className={cn(
                "rounded-2xl border shadow-sm",
                className
            )}
            {...props}
        />
    );
});
Card.displayName = "Card";

const CardHeader = React.forwardRef<View, CardProps>(({ className, ...props }, ref) => (
    <View
        ref={ref}
        className={cn("flex flex-col space-y-1.5 p-6", className)}
        {...props}
    />
));
CardHeader.displayName = "CardHeader";

const CardTitle = React.forwardRef<Text, CardProps>(({ className, ...props }, ref) => (
    <Text
        ref={ref as unknown as React.ForwardedRef<Text>}
        className={cn("font-semibold leading-none tracking-tight text-primary text-xl", className)}
        {...props}
    />
));
CardTitle.displayName = "CardTitle";

const CardDescription = React.forwardRef<Text, CardProps>(({ className, ...props }, ref) => (
    <Text
        ref={ref as unknown as React.ForwardedRef<Text>}
        className={cn("text-sm text-secondary mt-1", className)}
        {...props}
    />
));
CardDescription.displayName = "CardDescription";

const CardContent = React.forwardRef<View, CardProps>(({ className, ...props }, ref) => (
    <View ref={ref} className={cn("p-6 pt-0", className)} {...props} />
));
CardContent.displayName = "CardContent";

const CardFooter = React.forwardRef<View, CardProps>(({ className, ...props }, ref) => (
    <View
        ref={ref}
        className={cn("flex flex-row items-center p-6 pt-0", className)}
        {...props}
    />
));
CardFooter.displayName = "CardFooter";

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent };
