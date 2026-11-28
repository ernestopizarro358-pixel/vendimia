"use client";
// Cola de mensajes guardados en el teléfono cuando no hay señal (IndexedDB).
// Se envían solos cuando vuelve la conexión; nunca se pierde un audio.
import { api, ErrorApi } from "./supabaseBrowser";
import { hoyLocal } from "./formato";

export interface Pendiente {
  id: string;
  creado: string; // ISO
  fecha: string; // YYYY-MM-DD del día en que se grabó
  audio?: Blob;
  mimeType?: string;
  texto?: string;
  intentos: number;
  ultimoError?: string;
}

const DB = "vendimia";
const STORE = "pendientes";
const EVENTO = "vendimia-cola";

function abrir(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE, { keyPath: "id" });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

async function tx<T>(modo: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await abrir();
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, modo);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => {
      res(req.result);
      db.close();
    };
    t.onerror = () => rej(t.error);
  });
}

const avisar = () => window.dispatchEvent(new Event(EVENTO));
export const alCambiarCola = (fn: () => void) => {
  window.addEventListener(EVENTO, fn);
  return () => window.removeEventListener(EVENTO, fn);
};

export async function encolar(p: { audio?: Blob; mimeType?: string; texto?: string }): Promise<Pendiente> {
  const item: Pendiente = {
    id: crypto.randomUUID(),
    creado: new Date().toISOString(),
    fecha: hoyLocal(),
    intentos: 0,
    ...p,
  };
  await tx("readwrite", (s) => s.put(item));
  avisar();
  return item;
}

export async function listarPendientes(): Promise<Pendiente[]> {
  try {
    const todos = await tx<Pendiente[]>("readonly", (s) => s.getAll() as IDBRequest<Pendiente[]>);
    return todos.sort((a, b) => a.creado.localeCompare(b.creado));
  } catch {
    return [];
  }
}

export async function quitarPendiente(id: string) {
  await tx("readwrite", (s) => s.delete(id));
  avisar();
}

let sincronizando = false;

/** Envía lo pendiente. Devuelve cuántos se enviaron. Seguro de llamar muchas veces. */
export async function sincronizar(): Promise<{ enviados: number; quedan: number }> {
  if (sincronizando || !navigator.onLine) {
    const q = await listarPendientes();
    return { enviados: 0, quedan: q.length };
  }
  sincronizando = true;
  let enviados = 0;
  try {
    for (const p of await listarPendientes()) {
      const fd = new FormData();
      if (p.audio) {
        fd.append("audio", p.audio, p.mimeType?.includes("wav") ? "audio.wav" : "audio.webm");
        fd.append("mimeType", p.mimeType ?? p.audio.type);
      } else fd.append("texto", p.texto ?? "");
      fd.append("hoy", p.fecha);
      fd.append("guardar", "1");
      fd.append("client_id", p.id); // idempotente: si se reintenta, no se duplica
      try {
        await api("/api/procesar", { method: "POST", body: fd });
        await quitarPendiente(p.id);
        enviados++;
      } catch (e) {
        const err = e as ErrorApi;
        if (err.sinConexion) break; // se fue la señal: probamos después
        p.intentos++;
        p.ultimoError = err.message;
        await tx("readwrite", (s) => s.put(p));
        avisar();
        if (err.status === 401 || err.status === 403) break; // sesión: necesita entrar de nuevo
      }
    }
  } finally {
    sincronizando = false;
  }
  const quedan = (await listarPendientes()).length;
  return { enviados, quedan };
}
