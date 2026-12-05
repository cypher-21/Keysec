"use client";

import * as React from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectOption {
    value: string | number;
    label: string;
}

interface SelectProps {
    value: string;
    onChange: (value: string) => void;
    options: SelectOption[];
    placeholder?: string;
    disabled?: boolean;
    className?: string;
    'aria-invalid'?: boolean;
}

export function Select({
    value,
    onChange,
    options,
    placeholder = 'Select an option...',
    disabled = false,
    className,
    'aria-invalid': ariaInvalid,
}: SelectProps) {
    const [isOpen, setIsOpen] = React.useState(false);
    const [mounted, setMounted] = React.useState(false);
    const [position, setPosition] = React.useState<{
        top?: number;
        bottom?: number;
        left: number;
        width: number;
        maxHeight: number;
    }>({ top: 0, left: 0, width: 0, maxHeight: 300 });
    const containerRef = React.useRef<HTMLDivElement>(null);
    const triggerRef = React.useRef<HTMLButtonElement>(null);

    // Mount check for portal
    React.useEffect(() => {
        setMounted(true);
    }, []);

    // Find the selected option label (compare as strings)
    const selectedOption = options.find(opt => String(opt.value) === value);
    const displayValue = selectedOption?.label || placeholder;

    // Calculate position when opening
    const calculatePosition = React.useCallback(() => {
        if (!triggerRef.current) return;

        const rect = triggerRef.current.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const spaceBelow = viewportHeight - rect.bottom;
        const spaceAbove = rect.top;

        // Decide whether to open down or up
        // Open down if there's enough space (e.g. 200px) OR if there's more space below than above
        const openDown = spaceBelow >= 200 || spaceBelow > spaceAbove;

        if (openDown) {
            setPosition({
                top: rect.bottom + 4,
                left: rect.left,
                width: rect.width,
                maxHeight: Math.min(300, spaceBelow - 10),
            });
        } else {
            setPosition({
                bottom: viewportHeight - rect.top + 4,
                left: rect.left,
                width: rect.width,
                maxHeight: Math.min(300, spaceAbove - 10),
            });
        }
    }, []);

    // Update position on open and on scroll/resize
    React.useEffect(() => {
        if (!isOpen) return;

        calculatePosition();

        const handleUpdate = () => calculatePosition();
        window.addEventListener('scroll', handleUpdate, true);
        window.addEventListener('resize', handleUpdate);

        return () => {
            window.removeEventListener('scroll', handleUpdate, true);
            window.removeEventListener('resize', handleUpdate);
        };
    }, [isOpen, calculatePosition]);

    // Close dropdown when clicking outside
    React.useEffect(() => {
        if (!isOpen) return;

        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as HTMLElement;
            // Check if click is inside the container or the portal dropdown
            if (containerRef.current?.contains(target)) return;
            if (target.closest('[data-select-dropdown]')) return;
            setIsOpen(false);
        };

        // Delay to prevent immediate close
        const timer = setTimeout(() => {
            document.addEventListener('click', handleClickOutside);
        }, 10);

        return () => {
            clearTimeout(timer);
            document.removeEventListener('click', handleClickOutside);
        };
    }, [isOpen]);

    // Handle keyboard navigation
    const handleKeyDown = (event: React.KeyboardEvent) => {
        if (disabled) return;

        switch (event.key) {
            case 'Enter':
            case ' ':
                event.preventDefault();
                setIsOpen(!isOpen);
                break;
            case 'Escape':
                event.preventDefault();
                setIsOpen(false);
                break;
            case 'ArrowDown':
                event.preventDefault();
                if (!isOpen) {
                    setIsOpen(true);
                } else {
                    const currentIndex = options.findIndex(opt => String(opt.value) === value);
                    const nextIndex = currentIndex < options.length - 1 ? currentIndex + 1 : 0;
                    onChange(String(options[nextIndex].value));
                }
                break;
            case 'ArrowUp':
                event.preventDefault();
                if (!isOpen) {
                    setIsOpen(true);
                } else {
                    const currentIndex = options.findIndex(opt => String(opt.value) === value);
                    const prevIndex = currentIndex > 0 ? currentIndex - 1 : options.length - 1;
                    onChange(String(options[prevIndex].value));
                }
                break;
        }
    };

    const handleOptionClick = (optionValue: string | number, e: React.MouseEvent) => {
        e.stopPropagation();
        onChange(String(optionValue));
        setIsOpen(false);
        triggerRef.current?.focus();
    };

    return (
        <div ref={containerRef} className="relative">
            {/* Trigger Button */}
            <button
                ref={triggerRef}
                type="button"
                onClick={() => {
                    if (!disabled) {
                        calculatePosition();
                        setIsOpen(!isOpen);
                    }
                }}
                onKeyDown={handleKeyDown}
                disabled={disabled}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                data-invalid={ariaInvalid || undefined}
                className={cn(
                    "flex h-10 w-full items-center justify-between gap-2 rounded-md",
                    "border border-input bg-background px-3 py-2",
                    "text-sm text-foreground",
                    "ring-offset-background transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    "disabled:cursor-not-allowed disabled:opacity-50",
                    "hover:bg-muted/50 cursor-pointer",
                    !selectedOption && "text-muted-foreground",
                    ariaInvalid && "border-destructive focus-visible:ring-destructive",
                    className
                )}
            >
                <span className="truncate flex-1 text-left">{displayValue}</span>
                <ChevronDown
                    className={cn(
                        "h-4 w-4 flex-shrink-0 text-muted-foreground transition-transform duration-200",
                        isOpen && "rotate-180"
                    )}
                />
            </button>

            {/* Dropdown Portal */}
            {isOpen && mounted && createPortal(
                <div
                    data-select-dropdown
                    role="listbox"
                    style={{
                        position: 'fixed',
                        top: position.top,
                        bottom: position.bottom,
                        left: position.left,
                        width: position.width,
                        zIndex: 99999,
                    }}
                >
                    <div
                        style={{
                            maxHeight: position.maxHeight,
                            overflowY: 'auto',
                            overflowX: 'hidden',
                        }}
                        className={cn(
                            "rounded-lg border border-border shadow-xl",
                            "bg-card text-card-foreground",
                            "ring-1 ring-black/5 dark:ring-white/10",
                            "backdrop-blur-none",
                            "scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent"
                        )}
                    >
                        <div className="py-1">
                            {options.map((option, index) => {
                                const isSelected = String(option.value) === value;
                                const isLast = index === options.length - 1;
                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        role="option"
                                        aria-selected={isSelected}
                                        onClick={(e) => handleOptionClick(option.value, e)}
                                        className={cn(
                                            "flex w-full items-center gap-2 px-3 py-2.5",
                                            "text-sm text-popover-foreground",
                                            "outline-none transition-colors cursor-pointer",
                                            "hover:bg-accent hover:text-accent-foreground",
                                            "focus:bg-accent focus:text-accent-foreground",
                                            isSelected && "bg-primary/10 text-primary font-medium",
                                            !isLast && "border-b border-border/40"
                                        )}
                                    >
                                        <span className="flex-1 text-left truncate">{option.label}</span>
                                        {isSelected && (
                                            <Check className="h-4 w-4 flex-shrink-0" />
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}

export default Select;
