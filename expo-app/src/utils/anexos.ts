// Armazenamento permanente dos anexos (PDFs das ACC/AIEX).
//
// - Web: o seletor de arquivos devolve um link "blob:" que morre ao recarregar a
//   página. Por isso o arquivo é guardado no IndexedDB e referenciado como "idb:<id>".
// - Celular: o arquivo é copiado do cache (que o sistema pode limpar) para a pasta
//   de documentos do app.
import { Linking, Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

const IDB_PREFIX = 'idb:';
const DB_NAME = 'unigrade-anexos';
const STORE = 'arquivos';
const PASTA_NATIVA = (FileSystem.documentDirectory ?? '') + 'anexos/';

export class AnexoPerdidoError extends Error {
  constructor() {
    super('O arquivo deste anexo não está mais disponível. Anexe-o novamente.');
  }
}

interface RegistroIdb {
  id: string;
  nome: string;
  tipo: string;
  blob: Blob;
}

const novoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

// ---------------------------------------------------------------------------
// IndexedDB (web)
// ---------------------------------------------------------------------------
function abrirDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idb<T>(modo: IDBTransactionMode, acao: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await abrirDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, modo);
    const req = acao(tx.objectStore(STORE));
    let resultado: T;
    req.onsuccess = () => { resultado = req.result as T; };
    // Resolve só quando a transação termina (garante que a gravação foi concluída)
    tx.oncomplete = () => { db.close(); resolve(resultado); };
    tx.onerror = tx.onabort = () => { db.close(); reject(tx.error ?? req.error); };
  });
}

const blobParaDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

// ---------------------------------------------------------------------------
// API pública
// ---------------------------------------------------------------------------
export interface AnexoSelecionado {
  name: string;
  uri: string;
  mimeType?: string;
  file?: File;
}

/** Guarda o arquivo escolhido de forma permanente e devolve a nova referência. */
export async function salvarAnexo(asset: AnexoSelecionado): Promise<{ name: string; uri: string }> {
  const id = novoId();
  if (Platform.OS === 'web') {
    const blob = asset.file ?? (await (await fetch(asset.uri)).blob());
    await idb('readwrite', (s) => s.put({ id, nome: asset.name, tipo: asset.mimeType || blob.type, blob } as RegistroIdb));
    return { name: asset.name, uri: IDB_PREFIX + id };
  }
  await FileSystem.makeDirectoryAsync(PASTA_NATIVA, { intermediates: true }).catch(() => {});
  const destino = `${PASTA_NATIVA}${id}-${asset.name.replace(/[^\w.\-]/g, '_')}`;
  await FileSystem.copyAsync({ from: asset.uri, to: destino });
  return { name: asset.name, uri: destino };
}

/** Abre o anexo (nova aba na web; compartilhar/abrir no celular). */
export async function abrirAnexo(uri: string): Promise<void> {
  if (Platform.OS === 'web') {
    let url = uri;
    if (uri.startsWith(IDB_PREFIX)) {
      const reg = await idb<RegistroIdb | undefined>('readonly', (s) => s.get(uri.slice(IDB_PREFIX.length)));
      if (!reg) throw new AnexoPerdidoError();
      url = URL.createObjectURL(reg.blob);
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } else if (uri.startsWith('blob:')) {
      // Anexos salvos antes desta correção: só funcionam até recarregar a página
      try { await fetch(uri); } catch { throw new AnexoPerdidoError(); }
    }
    window.open(url, '_blank');
    return;
  }
  const info = await FileSystem.getInfoAsync(uri).catch(() => ({ exists: false }));
  if (!info.exists) throw new AnexoPerdidoError();
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri);
  } else if (await Linking.canOpenURL(uri)) {
    await Linking.openURL(uri);
  } else {
    throw new Error('O sistema não suporta abrir este arquivo diretamente.');
  }
}

/** Remove do armazenamento os anexos que nenhuma atividade usa mais. */
export async function limparAnexosOrfaos(urisEmUso: string[]): Promise<void> {
  const emUso = new Set(urisEmUso);
  try {
    if (Platform.OS === 'web') {
      const ids = await idb<IDBValidKey[]>('readonly', (s) => s.getAllKeys());
      for (const id of ids) {
        if (!emUso.has(IDB_PREFIX + String(id))) await idb('readwrite', (s) => s.delete(id));
      }
      return;
    }
    const nomes = await FileSystem.readDirectoryAsync(PASTA_NATIVA).catch(() => [] as string[]);
    for (const nome of nomes) {
      if (!emUso.has(PASTA_NATIVA + nome)) await FileSystem.deleteAsync(PASTA_NATIVA + nome, { idempotent: true });
    }
  } catch (e) {
    console.warn('Não foi possível limpar anexos antigos:', e);
  }
}

// ---------------------------------------------------------------------------
// Backup: converte anexos para texto (data URL) e de volta
// ---------------------------------------------------------------------------
export interface AnexoExportado {
  nome: string;
  dataUrl: string;
}

export async function exportarAnexo(uri: string, nome: string): Promise<AnexoExportado | null> {
  try {
    if (Platform.OS === 'web') {
      if (uri.startsWith(IDB_PREFIX)) {
        const reg = await idb<RegistroIdb | undefined>('readonly', (s) => s.get(uri.slice(IDB_PREFIX.length)));
        return reg ? { nome: reg.nome, dataUrl: await blobParaDataUrl(reg.blob) } : null;
      }
      const blob = await (await fetch(uri)).blob();
      return { nome, dataUrl: await blobParaDataUrl(blob) };
    }
    const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
    return { nome, dataUrl: `data:application/pdf;base64,${base64}` };
  } catch {
    return null; // arquivo já perdido: o backup segue sem ele
  }
}

export async function importarAnexo(anexo: AnexoExportado): Promise<string> {
  if (Platform.OS === 'web') {
    const blob = await (await fetch(anexo.dataUrl)).blob();
    const id = novoId();
    await idb('readwrite', (s) => s.put({ id, nome: anexo.nome, tipo: blob.type, blob } as RegistroIdb));
    return IDB_PREFIX + id;
  }
  await FileSystem.makeDirectoryAsync(PASTA_NATIVA, { intermediates: true }).catch(() => {});
  const destino = `${PASTA_NATIVA}${novoId()}-${anexo.nome.replace(/[^\w.\-]/g, '_')}`;
  await FileSystem.writeAsStringAsync(destino, anexo.dataUrl.split(',')[1] ?? '', { encoding: FileSystem.EncodingType.Base64 });
  return destino;
}
