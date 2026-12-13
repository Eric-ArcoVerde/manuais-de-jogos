// Configuração do site. É o único arquivo que precisa mudar ao publicar.

// URL do CSV publicado do Google Sheets
// (Arquivo → Compartilhar → Publicar na Web → aba "jogos" → CSV).
// Planilha "Noite de Jogos 2026", aba "jogos". Para testes sem a planilha, dá para usar
// 'data/exemplo.csv' (3 jogos fictícios) ou 'data/teste-local.csv' (só existe no seu PC).
export const CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQt9K-TivJ-He8m1IFMsXE86BEbQv8OCWoE40DT9ASOHY-vFM_5SO9opBLExMAjODKEEcg975I4a4bp/pub?gid=0&single=true&output=csv';

// Endereço final do site no GitHub Pages, usado nos QR codes.
// Ex.: 'https://seu-usuario.github.io/manuais-de-jogos/'
export const SITE_URL = 'https://SEU-USUARIO.github.io/manuais-de-jogos/';

// Backup offline gerado por scripts/atualizar-backup.mjs
export const JSON_BACKUP_URL = 'data/jogos.json';

// Tempo máximo esperando a planilha antes de cair para o cache/backup.
export const TIMEOUT_MS = 5000;

// Chave da cópia local (localStorage) da última lista carregada com sucesso.
export const STORAGE_KEY = 'noite-board-games:jogos:v1';
