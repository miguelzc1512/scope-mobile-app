import React from 'react';
import { Text, TouchableOpacity, TouchableOpacityProps, StyleProp, ViewStyle, ActivityIndicator } from 'react-native';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../utils/cn';

const buttonVariants = cva(
    "flex-row items-center justify-center rounded-md active:opacity-70 transition-opacity",
    {
        variants: {
            variant: {
                default: "bg-[#E0E0E0] text-[#1A1A1A]", // bg-silver.light
                destructive: "bg-red-500",
                outline: "border border-gray-700 bg-transparent",
                secondary: "bg-[#2D2D2D]", // metallic.dark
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
                default: "text-[#1A1A1A]", // metallic.black
                destructive: "text-white",
                outline: "text-[#E0E0E0]",
                secondary: "text-[#E0E0E0]",
                ghost: "text-[#E0E0E0]",
                link: "text-[#E0E0E0] underline",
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
        return (
            <TouchableOpacity
                ref={ref}
                style={style}
                activeOpacity={0.7}
                className={cn(buttonVariants({ variant, size }), className, props.disabled && "opacity-50")}
                {...props}
            >
                {loading ? (
                    <ActivityIndicator color={variant === 'default' ? '#1A1A1A' : '#E0E0E0'} />
                ) : children ? (
                    children
                ) : (
                    <Text className={cn(textVariants({ variant, size }))}>
                        {label}
                    </Text>
                )}
            </TouchableOpacity>
        );
    }
);
Button.displayName = "Button";

export { Button, buttonVariants };
