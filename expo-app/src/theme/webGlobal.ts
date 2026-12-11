import { Platform } from 'react-native';
import { colors } from './colors';

// Estilos globais só da web: as partes que o navegador desenha com padrão próprio
// (fonte, seleção de texto, barra de rolagem, anel de foco, números) passam a seguir a paleta.
export function installWebGlobalStyles() {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  if (document.getElementById('unigrade-global')) return;

  const font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&display=swap';
  document.head.appendChild(font);

  const style = document.createElement('style');
  style.id = 'unigrade-global';
  style.textContent = `
    html, body { background: ${colors.background}; color-scheme: dark; }
    div, span, input, textarea, button { font-family: 'Figtree', system-ui, 'Segoe UI', Roboto, sans-serif !important; }
    body { -webkit-font-smoothing: antialiased; font-variant-numeric: tabular-nums; }
    ::selection { background: ${colors.disponivel}; color: ${colors.onAccent}; }
    * { scrollbar-width: thin; scrollbar-color: ${colors.border} transparent; }
    *::-webkit-scrollbar { width: 10px; height: 10px; }
    *::-webkit-scrollbar-thumb { background: ${colors.border}; border-radius: 8px; border: 2px solid ${colors.background}; }
    *::-webkit-scrollbar-thumb:hover { background: ${colors.textMuted}; }
    [tabindex]:focus-visible, button:focus-visible, input:focus-visible, textarea:focus-visible {
      outline: 2px solid ${colors.disponivel}; outline-offset: 2px; border-radius: 8px;
    }
    input, textarea { caret-color: ${colors.disponivel}; }
    input:focus, textarea:focus { outline: none; }
    input:focus-visible, textarea:focus-visible { outline: none; }
    [role="button"], [role="tab"] { cursor: pointer; }
  `;
  document.head.appendChild(style);
}
