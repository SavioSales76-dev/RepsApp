const http = require('http');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Migrações do Drizzle (.sql) entram no bundle.
config.resolver.sourceExts.push('sql');

// expo-sqlite no web: o .wasm vira asset e a página precisa de isolamento entre origens
// (SharedArrayBuffer). Só vale para o servidor de desenvolvimento; em produção os mesmos
// cabeçalhos vêm do plugin do expo-router no app.json.
if (!config.resolver.assetExts.includes('wasm')) {
  config.resolver.assetExts.push('wasm');
}

// O HTML da página é servido antes do middleware do Metro, então os cabeçalhos entram em
// todas as respostas do servidor de desenvolvimento.
const writeHead = http.ServerResponse.prototype.writeHead;
http.ServerResponse.prototype.writeHead = function (...args) {
  if (!this.headersSent) {
    this.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    this.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  }
  return writeHead.apply(this, args);
};

module.exports = config;
