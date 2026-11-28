"use client";

export function Cargando({ texto = "Cargando datos…" }: { texto?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-lg font-semibold text-stone-600">
      <span className="h-7 w-7 animate-spin rounded-full border-4 border-vino-200 border-t-vino-700" />
      {texto}
    </div>
  );
}

export function ErrorCarga({ mensaje, reintentar }: { mensaje: string; reintentar: () => void }) {
  return (
    <div role="alert" className="mx-auto mt-8 max-w-lg rounded-2xl border-2 border-red-300 bg-red-50 p-5 text-red-900">
      <p className="text-lg font-bold">No se pudieron cargar los datos</p>
      <p className="mt-1">{mensaje}</p>
      <button onClick={reintentar} className="btn-primario mt-4">
        Reintentar
      </button>
    </div>
  );
}
