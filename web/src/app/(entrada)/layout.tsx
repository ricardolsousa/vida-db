// Ecrãs de entrada (nova despesa, tarefa, abastecimento...): abrem por cima, sem barra inferior.
export default function EntradaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto min-h-dvh max-w-md px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.75rem,env(safe-area-inset-top))]">
      {children}
    </div>
  );
}
