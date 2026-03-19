import React from 'react';
import { Text, TouchableOpacity, TouchableOpacityProps, StyleProp, ViewStyle, ActivityIndicator } from 'react-native';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../utils/cn';
import { useTheme } from '../../context/ThemeContext';

const buttonVariants = cva(
    "flex-row items-center justify-center rounded-md active:opacity-70 transition-opacity",
    {
        variants: {
            variant: {
                default: "bg-surface text-primary",
                destructive: "bg-rose-500",
                outline: "border border-border bg-transparent",
                secondary: "bg-surface text-primary border border-border",
                ghost: "bg-transparent",
                link: "bg-transparent",
            },
            size: {
                default: "h-12 px-6 py-3",
                sm: "h-10 rounded-md px-4",
                lg: "h-14 rounded-md px-8",
                icon: "h-12 w-12",
            },
        },
        defaultVariants: {
            variant: "default",
            size: "default",
        },
    }
);

const textVariants = cva(
    "font-semibold text-center",
    {
        variants: {
            variant: {
                default: "text-primary",
                destructive: "text-white",
                outline: "text-primary",
                secondary: "text-primary",
                ghost: "text-primary",
                link: "text-primary underline",
            },
            size: {
                default: "text-base",
                sm: "text-sm",
                lg: "text-lg",
                icon: "",
            },
        },
        defaultVariants: {
            variant: "default",
            size: "default",
        },
    }
);

export interface ButtonProps
    extends TouchableOpacityProps,
    VariantProps<typeof buttonVariants> {
    label?: string;
    loading?: boolean;
}

const Button = React.forwardRef<React.ElementRef<typeof TouchableOpacity>, ButtonProps>(
    ({ className, variant, size, label, loading, children, style, ...props }, ref) => {
        const { colors } = useTheme();

        return (
            <TouchableOpacity
                ref={ref}
                style={style}
                activeOpacity={0.7}
                className={cn(buttonVariants({ variant, size }), className, props.disabled && "opacity-50")}
                {...props}
            >
                {loading ? (
                    <ActivityIndicator color={variant === 'destructive' ? '#FFFFFF' : colors.textPrimary} />
                ) : children ? (
                    children
                ) : (
                    <Text 
                        className={cn(textVariants({ variant, size }))}
                        style={{ color: variant === 'destructive' ? '#FFFFFF' : colors.textPrimary }}
                    >
                        {label}
                    </Text>

                )}
            </TouchableOpacity>
        );
    }
);
Button.displayName = "Button";

export { Button, buttonVariants };
