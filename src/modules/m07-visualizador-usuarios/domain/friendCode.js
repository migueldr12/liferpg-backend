const crypto = require('crypto');

// Sin 0/O ni 1/I/L: el código se lee y se dicta sin confusiones.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const FRIEND_CODE_REGEX = /^[A-Z2-9]{4}-[A-Z2-9]{4}$/;

// 8 caracteres de un alfabeto de 31 símbolos con crypto.randomInt (aleatorio real, sin sesgo).
function generateFriendCode() {
  let raw = '';
  for (let i = 0; i < 8; i += 1) raw += ALPHABET[crypto.randomInt(ALPHABET.length)];
  return `${raw.slice(0, 4)}-${raw.slice(4)}`;
}

// Acepta minúsculas, espacios y guiones de más; devuelve null si no tiene el formato.
function normalizeFriendCode(input) {
  const raw = String(input ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (raw.length !== 8) return null;
  const code = `${raw.slice(0, 4)}-${raw.slice(4)}`;
  return FRIEND_CODE_REGEX.test(code) ? code : null;
}

module.exports = { generateFriendCode, normalizeFriendCode, FRIEND_CODE_REGEX };
