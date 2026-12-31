export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-4">
      <div className="relative z-10 w-full">
        {children}
      </div>
    </div>
  )
}
