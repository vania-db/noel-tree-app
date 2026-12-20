# 🎄 Noel Tree App (v2 — Editorial 3D + Supabase)

configurador 3D de árbol y cajas/objetos con estética editorial sobre fondo navideño-futurista, doble código, cartas hasta 6 000 caracteres y apertura bloqueada en servidor hasta el **24 de diciembre a las 8:00 AM (Ciudad de México)**.

## Seguridad implementada
* CSP restrictiva (`'self'` + dominio Supabase) y `three.module.js` local.
* Validación estricta de tipos, longitudes y *allowlists* (`js/security.js`).
* Renderizado seguro con `.textContent` (sin `innerHTML`).
* Verificación de código y hora del servidor pensada para Edge Functions de Supabase.
