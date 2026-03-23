"use client";

interface CardProps {
  raised?: boolean;
  hoverable?: boolean;
  children: React.ReactNode;
  className?: string;
}

interface CardSectionProps {
  children: React.ReactNode;
  className?: string;
}

function CardRoot({ raised = false, hoverable = false, children, className = "" }: CardProps) {
  return (
    <div
      className={`
        rounded-xl border
        ${raised ? "bg-surface-raised border-border" : "bg-surface border-border-subtle"}
        ${hoverable ? "transition-colors duration-200 hover:border-accent/50" : ""}
        ${className}
      `}
    >
      {children}
    </div>
  );
}

function CardHeader({ children, className = "" }: CardSectionProps) {
  return (
    <div className={`px-5 py-4 border-b border-border-subtle ${className}`}>
      {children}
    </div>
  );
}

function CardBody({ children, className = "" }: CardSectionProps) {
  return (
    <div className={`px-5 py-4 ${className}`}>
      {children}
    </div>
  );
}

function CardFooter({ children, className = "" }: CardSectionProps) {
  return (
    <div className={`px-5 py-3 border-t border-border-subtle ${className}`}>
      {children}
    </div>
  );
}

export const Card = Object.assign(CardRoot, {
  Header: CardHeader,
  Body: CardBody,
  Footer: CardFooter,
});
