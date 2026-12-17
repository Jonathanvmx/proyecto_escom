// src/app/(Auth)/layout.tsx
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-grow items-center justify-center p-4 bg-muted/30 min-h-[calc(100vh-8rem)]">
      {children}
    </div>
  );
}
