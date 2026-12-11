import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface SpecimenReviewSectionProps {
    icon: LucideIcon;
    title: string;
    headerContent?: ReactNode;
    children: ReactNode;
}

export default function SpecimenReviewSection({
    icon: Icon,
    title,
    headerContent,
    children,
}: SpecimenReviewSectionProps) {
    return (
        <section className="space-y-2">
            <div className="flex items-center gap-2">
                <Icon className="text-primary size-4" aria-hidden="true" />
                <h3 className="text-sm font-semibold">{title}</h3>
                {headerContent}
            </div>
            {children}
        </section>
    );
}
