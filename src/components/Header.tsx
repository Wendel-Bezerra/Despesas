export function Header() {
  return (
    <header className="flex items-center justify-between mb-10">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-amber flex items-center justify-center shadow-glow">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#16263A"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-6 h-6"
          >
            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
          </svg>
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-amber tracking-tight">
            Expense Tracker
          </h1>
          <p className="text-xs sm:text-sm text-amber/50">Controle suas despesas com simplicidade</p>
        </div>
      </div>
    </header>
  )
}
