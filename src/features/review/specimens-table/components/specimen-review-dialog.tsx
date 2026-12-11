'use client';

import type { ReactNode } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';

interface SpecimenReviewDialogProps {
    onClose: () => void;
    children: ReactNode;
}

export default function SpecimenReviewDialog({
    onClose,
    children,
}: SpecimenReviewDialogProps) {
    return (
        <Dialog open onOpenChange={open => !open && onClose()}>
            <DialogContent
                className="max-h-[95vh] grid-cols-1 overflow-y-auto sm:max-w-7xl"
                onInteractOutside={event => {
                    if (
                        event.target instanceof Element &&
                        event.target.closest('[data-sonner-toaster]')
                    )
                        event.preventDefault();
                }}
            >
                {children}
            </DialogContent>
        </Dialog>
    );
}
