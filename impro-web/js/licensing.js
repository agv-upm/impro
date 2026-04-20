// licensing.js — EN academic open-access build: no freemium, no limits.
// This module keeps the original export surface so existing importers continue
// to work, but every gate returns "Pro with no limits". There is no UI and no
// persisted key on this build.

export const LIMITES_FREE = {};

export function localStorageDisponible() { return true; }
export function validarClave()  { return false; }
export function getModo()       { return 'pro'; }
export function esFree()        { return false; }
export function esPro()         { return true; }
export function getClave()      { return null; }
export function activarClave()  { return false; }
export function desactivar()    {}
export function onCambioLicencia() { return () => {}; }
export function puedeCrear()    { return true; }
export function mensajeLimite() { return ''; }
export function textoMarcaAgua() { return ''; }
export const URL_COMPRAR = '';
