import { useWindowDimensions } from 'react-native';

// Largura da barra lateral recolhida (App.tsx) — usada para estimar a área útil no PC.
export const SIDEBAR_COLLAPSED_WIDTH = 80;
// Largura máxima do conteúdo em telas grandes.
export const CONTENT_MAX_WIDTH = 1440;

export interface LayoutInfo {
  /** Largura útil do conteúdo (já descontando sidebar e limitada ao máximo). */
  contentWidth: number;
  /** Tela de computador (sidebar lateral). */
  isDesktop: boolean;
  /** Tela larga, com espaço para 3+ colunas. */
  isWide: boolean;
  /** Colunas ideais para os cards de disciplina. */
  columns: number;
  /** Espaçamento horizontal da página. */
  pagePadding: number;
}

export function useLayout(): LayoutInfo {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const contentWidth = Math.min(isDesktop ? width - SIDEBAR_COLLAPSED_WIDTH : width, CONTENT_MAX_WIDTH);
  const isWide = contentWidth >= 1000;
  const columns = contentWidth >= 1300 ? 4 : contentWidth >= 960 ? 3 : contentWidth >= 560 ? 2 : 1;
  const pagePadding = isDesktop ? 32 : 16;
  return { contentWidth, isDesktop, isWide, columns, pagePadding };
}
