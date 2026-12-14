// Backup completo do progresso: status das disciplinas de todos os cursos,
// notas, reprovações, ACC/AIEX (com os PDFs anexados) e o curso selecionado.
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { AnexoExportado, exportarAnexo, importarAnexo } from './anexos';

const PREFIXO_CHAVES = '@grade_curricular';
const ACC_KEY = '@grade_curricular_acc_v2';
export const ULTIMO_BACKUP_KEY = '@unigrade_ultimo_backup'; // fora do prefixo: não entra no backup

export interface ArquivoBackup {
  app: 'unigrade';
  versao: 1;
  criadoEm: string;
  dados: Record<string, string>;
  anexos: Record<string, AnexoExportado>;
}

interface ItemComAnexo {
  nomeDocumento?: string;
  uriDocumento?: string;
}

const itensComAnexo = (accJson: string | undefined): ItemComAnexo[] => {
  if (!accJson) return [];
  try {
    const acc = JSON.parse(accJson);
    return [...(acc.listaAcc || []), ...(acc.listaAiex || [])].filter((i: ItemComAnexo) => i.uriDocumento);
  } catch {
    return [];
  }
};

export interface ResumoBackup {
  anexosIncluidos: number;
  anexosPerdidos: number;
}

/** Gera o backup e o entrega ao usuário (download na web, compartilhar no celular). */
export async function fazerBackup(): Promise<ResumoBackup> {
  const chaves = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIXO_CHAVES));
  const pares = await AsyncStorage.multiGet(chaves);
  const dados: Record<string, string> = {};
  pares.forEach(([k, v]) => { if (v !== null) dados[k] = v; });

  const anexos: Record<string, AnexoExportado> = {};
  let anexosPerdidos = 0;
  for (const item of itensComAnexo(dados[ACC_KEY])) {
    const exportado = await exportarAnexo(item.uriDocumento!, item.nomeDocumento || 'anexo.pdf');
    if (exportado) anexos[item.uriDocumento!] = exportado;
    else anexosPerdidos++;
  }

  const agora = new Date();
  const arquivo: ArquivoBackup = { app: 'unigrade', versao: 1, criadoEm: agora.toISOString(), dados, anexos };
  const conteudo = JSON.stringify(arquivo);
  const nome = `unigrade-backup-${agora.toISOString().slice(0, 10)}.json`;

  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([conteudo], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    a.click();
    URL.revokeObjectURL(url);
  } else {
    const destino = (FileSystem.cacheDirectory ?? '') + nome;
    await FileSystem.writeAsStringAsync(destino, conteudo);
    if (!(await Sharing.isAvailableAsync())) throw new Error('Compartilhamento indisponível neste dispositivo.');
    await Sharing.shareAsync(destino, { mimeType: 'application/json', dialogTitle: 'Salvar backup do UniGrade' });
  }

  await AsyncStorage.setItem(ULTIMO_BACKUP_KEY, agora.toISOString());
  return { anexosIncluidos: Object.keys(anexos).length, anexosPerdidos };
}

/** Pede o arquivo ao usuário e valida. Retorna null se ele cancelar. */
export async function escolherBackup(): Promise<ArquivoBackup | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', '*/*'], copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.length) return null;
  const asset = res.assets[0];
  const texto = Platform.OS === 'web' && asset.file
    ? await asset.file.text()
    : await FileSystem.readAsStringAsync(asset.uri);

  let arquivo: ArquivoBackup;
  try {
    arquivo = JSON.parse(texto);
  } catch {
    throw new Error('O arquivo não é um backup válido do UniGrade.');
  }
  if (arquivo?.app !== 'unigrade' || typeof arquivo.dados !== 'object' || !arquivo.dados) {
    throw new Error('O arquivo não é um backup válido do UniGrade.');
  }
  if (arquivo.versao > 1) throw new Error('Este backup foi feito por uma versão mais nova do app.');
  return arquivo;
}

/** Substitui todos os dados locais pelos do backup. */
export async function restaurarBackup(arquivo: ArquivoBackup): Promise<void> {
  const dados = { ...arquivo.dados };

  // Recria os anexos e atualiza as referências nas atividades
  if (dados[ACC_KEY] && arquivo.anexos) {
    const acc = JSON.parse(dados[ACC_KEY]);
    for (const lista of ['listaAcc', 'listaAiex'] as const) {
      for (const item of (acc[lista] || []) as ItemComAnexo[]) {
        const anexo = item.uriDocumento ? arquivo.anexos[item.uriDocumento] : undefined;
        if (anexo) item.uriDocumento = await importarAnexo(anexo);
      }
    }
    dados[ACC_KEY] = JSON.stringify(acc);
  }

  const atuais = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIXO_CHAVES));
  await AsyncStorage.multiRemove(atuais);
  await AsyncStorage.multiSet(Object.entries(dados).filter(([k]) => k.startsWith(PREFIXO_CHAVES)));
}

export function descreverBackup(arquivo: ArquivoBackup): string {
  const data = new Date(arquivo.criadoEm);
  const quando = isNaN(data.getTime()) ? 'data desconhecida' : data.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  const anexos = Object.keys(arquivo.anexos || {}).length;
  return `Backup de ${quando}${anexos ? `, com ${anexos} anexo(s)` : ''}.`;
}
