// Configuração do site. É o único arquivo que precisa mudar ao publicar.

// URL do CSV publicado do Google Sheets
// (Arquivo → Compartilhar → Publicar na Web → aba "jogos" → CSV).
// Enquanto a planilha não estiver publicada, usa o CSV de exemplo local.
export const CSV_URL = 'data/exemplo.csv';

// Endereço final do site no GitHub Pages, usado nos QR codes.
// Ex.: 'https://seu-usuario.github.io/manuais-de-jogos/'
export const SITE_URL = 'https://SEU-USUARIO.github.io/manuais-de-jogos/';

// Backup offline gerado por scripts/atualizar-backup.mjs
export const JSON_BACKUP_URL = 'data/jogos.json';

// Tempo máximo esperando a planilha antes de cair para o cache/backup.
export const TIMEOUT_MS = 5000;

// Chave da cópia local (localStorage) da última lista carregada com sucesso.
export const STORAGE_KEY = 'noite-board-games:jogos:v1';
