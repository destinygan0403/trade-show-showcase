export type Lang = "en" | "fr" | "es";
export const LANGS: readonly Lang[] = ["en", "fr", "es"];
export const LANG_NAMES: Record<Lang, string> = { en: "English", fr: "Français", es: "Español" };
export const LANG_INDEX: Record<Lang, 0 | 1 | 2> = { en: 0, fr: 1, es: 2 };
export const LOCALES: Record<Lang, string> = { en: "en-GB", fr: "fr-FR", es: "es-ES" };

export function isLang(v: unknown): v is Lang {
  return v === "en" || v === "fr" || v === "es";
}

/** First supported language in the browser's preference list, English otherwise. */
export function pickLang(preferred: readonly string[]): Lang {
  for (const raw of preferred) {
    const code = String(raw).toLowerCase().split("-")[0];
    if (isLang(code)) return code;
  }
  return "en";
}

// [English, Français, Español]
export const D = {
  "nav.Accounts": ["Accounts", "Comptes", "Cuentas"],
  "nav.Trade": ["Trade", "Trading", "Operar"],
  "nav.Insights": ["Insights", "Analyses", "Análisis"],
  "nav.Performance": ["Performance", "Performance", "Rendimiento"],
  "nav.Profile": ["Profile", "Profil", "Perfil"],

  "tab.Open": ["Open", "Ouvertes", "Abiertas"],
  "tab.Pending": ["Pending", "En attente", "Pendientes"],
  "tab.Closed": ["Closed", "Clôturées", "Cerradas"],
  "tab.History": ["History", "Historique", "Historial"],
  "empty.Open": ["No open positions", "Aucune position ouverte", "Sin posiciones abiertas"],
  "empty.Pending": ["No pending positions", "Aucune position en attente", "Sin posiciones pendientes"],
  "empty.Closed": ["No closed positions", "Aucune position clôturée", "Sin posiciones cerradas"],
  "empty.History": ["No transactions", "Aucune transaction", "Sin transacciones"],

  "unverified.title": ["Account not verified", "Compte non vérifié", "Cuenta no verificada"],
  "unverified.body": [
    "Your account is awaiting validation. Trading, deposits and withdrawals are unavailable until your account is verified.",
    "Votre compte est en attente de validation. Le trading, les dépôts et les retraits sont indisponibles tant que votre compte n’est pas vérifié.",
    "Su cuenta está pendiente de validación. El trading, los depósitos y los retiros no están disponibles hasta que su cuenta sea verificada.",
  ],
  "unverified.toast": [
    "Account not verified — awaiting validation",
    "Compte non vérifié — en attente de validation",
    "Cuenta no verificada — pendiente de validación",
  ],
  "verified.badge": ["Verified account", "Compte vérifié", "Cuenta verificada"],
  "acct.real": ["Real", "Réel", "Real"],

  "action.trade": ["Trade", "Trader", "Operar"],
  "action.deposit": ["Deposit", "Dépôt", "Depósito"],
  "action.withdraw": ["Withdraw", "Retrait", "Retiro"],
  "accountMenu": ["Account menu", "Menu du compte", "Menú de la cuenta"],

  "totalPL": ["Total P/L:", "P/L total :", "P/L total:"],
  "at": ["at", "à", "a"],
  "lot": ["lot", "lot", "lote"],
  "close": ["Close", "Fermer", "Cerrar"],
  "back": ["Back", "Retour", "Volver"],
  "side.Buy": ["Buy", "Achat", "Compra"],
  "side.Sell": ["Sell", "Vente", "Venta"],

  "toast.positionClosed": ["Position closed", "Position clôturée", "Posición cerrada"],
  "toast.noOpen": ["No open positions", "Aucune position ouverte", "Sin posiciones abiertas"],
  "toast.closing": ["Closing {n} position(s)", "Clôture de {n} position(s)", "Cerrando {n} posición(es)"],
  "toast.txDeleted": ["Transaction deleted", "Transaction supprimée", "Transacción eliminada"],

  "kind.deposit": ["Deposit", "Dépôt", "Depósito"],
  "kind.withdrawal": ["Withdrawal", "Retrait", "Retiro"],
  "method.bank_transfer": ["Bank transfer", "Virement bancaire", "Transferencia bancaria"],
  "method.card": ["Card", "Carte", "Tarjeta"],
  "method.btc": ["Bitcoin", "Bitcoin", "Bitcoin"],
  "method.usdt": ["USDT (TRC20)", "USDT (TRC20)", "USDT (TRC20)"],
  "method.giftcard": ["Gift card", "Carte cadeau", "Tarjeta regalo"],
  "status.pending": ["Pending", "En attente", "Pendiente"],
  "status.approved": ["Completed", "Effectué", "Completado"],
  "status.rejected": ["Declined", "Refusé", "Rechazado"],

  "tx.details": ["Transaction details", "Détails de la transaction", "Detalles de la transacción"],
  "tx.type": ["Type", "Type", "Tipo"],
  "tx.amount": ["Amount", "Montant", "Importe"],
  "tx.method": ["Method", "Méthode", "Método"],
  "tx.status": ["Status", "Statut", "Estado"],
  "tx.date": ["Date", "Date", "Fecha"],
  "tx.processed": ["Processed", "Traité le", "Procesado"],
  "tx.destination": ["Destination", "Destinataire", "Destino"],
  "tx.card": ["Card", "Carte", "Tarjeta"],
  "tx.reference": ["Reference", "Référence", "Referencia"],
  "tx.note": ["Note", "Note", "Nota"],
  "tx.id": ["Transaction ID", "N° de transaction", "ID de transacción"],
  "tx.delete": ["Delete transaction", "Supprimer la transaction", "Eliminar la transacción"],
  "tx.deleteConfirm": [
    "Delete this transaction permanently?",
    "Supprimer définitivement cette transaction ?",
    "¿Eliminar esta transacción de forma permanente?",
  ],

  "trade.balance": ["Balance:", "Solde :", "Saldo:"],
  "trade.equity": ["Equity:", "Fonds propres :", "Patrimonio:"],
  "trade.freeMargin": ["Free Margin:", "Marge libre :", "Margen libre:"],
  "trade.open": ["Open a position", "Ouvrir une position", "Abrir una posición"],
  "trade.closeAll": ["Close all positions", "Fermer toutes les positions", "Cerrar todas las posiciones"],
  "trade.positions": ["Positions", "Positions", "Posiciones"],
  "trade.menu": ["Menu", "Menu", "Menú"],

  "insights.news": ["Market News", "Actualités du marché", "Noticias del mercado"],
  "insights.calendar": ["Economic Calendar", "Calendrier économique", "Calendario económico"],

  "profile.title": ["Profile", "Profil", "Perfil"],
  "profile.fullName": ["Full name", "Nom complet", "Nombre completo"],
  "profile.email": ["Email", "E-mail", "Correo electrónico"],
  "profile.accountId": ["Account ID", "N° de compte", "ID de cuenta"],
  "profile.currency": ["Base currency", "Devise du compte", "Divisa de la cuenta"],
  "profile.changePassword": ["Change password", "Changer le mot de passe", "Cambiar la contraseña"],
  "profile.biometric": ["Biometric login", "Connexion biométrique", "Inicio biométrico"],
  "profile.off": ["Off", "Désactivé", "Desactivado"],
  "profile.on": ["On", "Activé", "Activado"],
  "profile.twoFactor": ["Two-factor auth", "Double authentification", "Autenticación en dos pasos"],
  "profile.enabled": ["Enabled", "Activée", "Activada"],
  "profile.devices": ["Trusted devices", "Appareils de confiance", "Dispositivos de confianza"],
  "profile.oneDevice": ["1 device", "1 appareil", "1 dispositivo"],
  "profile.notifications": ["Notifications", "Notifications", "Notificaciones"],
  "profile.language": ["Language", "Langue", "Idioma"],
  "profile.statements": ["Statements & reports", "Relevés et rapports", "Extractos e informes"],
  "profile.help": ["Help & Support", "Aide et assistance", "Ayuda y soporte"],
  "profile.about": ["About", "À propos", "Acerca de"],
  "profile.appearance": ["Appearance", "Apparence", "Apariencia"],
  "profile.lightTheme": ["Light theme", "Thème clair", "Tema claro"],
  "profile.darkTheme": ["Dark theme", "Thème sombre", "Tema oscuro"],
  "profile.dark": ["Dark", "Sombre", "Oscuro"],
  "profile.light": ["Light", "Clair", "Claro"],
  "profile.groupAccount": ["Account", "Compte", "Cuenta"],
  "profile.groupSecurity": ["Security", "Sécurité", "Seguridad"],
  "profile.groupPrefs": ["Preferences", "Préférences", "Preferencias"],
  "profile.groupSupport": ["Support", "Assistance", "Soporte"],
  "profile.signOut": ["Sign out", "Se déconnecter", "Cerrar sesión"],

  "broker.title": ["Top up the broker", "Recharger le broker", "Recargar el bróker"],
  "broker.giftTitle": ["Top up with a gift card", "Recharge via carte cadeau", "Recarga con tarjeta regalo"],
  "broker.giftIntro": [
    "Enter the amount and the code of your gift card to top up your account.",
    "Saisissez le montant et le code de votre carte cadeau pour recharger votre compte.",
    "Introduzca el importe y el código de su tarjeta regalo para recargar su cuenta.",
  ],
  "broker.amount": ["Amount ({cur})", "Montant ({cur})", "Importe ({cur})"],
  "broker.giftCode": ["Gift card code", "Code de la carte cadeau", "Código de la tarjeta regalo"],
  "broker.processing": ["Processing…", "Traitement…", "Procesando…"],
  "broker.giftSubmit": ["Top up with gift card", "Recharger via carte cadeau", "Recargar con tarjeta regalo"],
  "broker.intro": [
    "Send the desired amount to the address below. Your account will be credited upon receipt.",
    "Envoyez le montant souhaité à l'adresse ci-dessous. Votre compte sera crédité dès réception.",
    "Envíe el importe deseado a la dirección indicada. Su cuenta se acreditará al recibirlo.",
  ],
  "broker.address": ["Broker address", "Adresse du broker", "Dirección del bróker"],
  "broker.qrAlt": ["Broker deposit QR code", "QR code de dépôt du broker", "Código QR de depósito del bróker"],
  "broker.copy": ["Copy address", "Copier l'adresse", "Copiar la dirección"],
  "broker.paid": ["I have made the payment", "J'ai effectué le paiement", "He realizado el pago"],
  "broker.other": ["Other method", "Autre méthode", "Otro método"],
  "broker.copied": ["Address copied", "Adresse copiée", "Dirección copiada"],
  "broker.copyFailed": ["Copy failed", "Échec de la copie", "No se pudo copiar"],
  "broker.giftDone": [
    "Gift card top-up completed",
    "Recharge par carte cadeau effectuée",
    "Recarga con tarjeta regalo realizada",
  ],
  "broker.failed": ["The top-up failed", "La recharge a échoué", "La recarga ha fallado"],
  "err.amount": ["Enter a valid amount", "Entrez un montant valide", "Introduzca un importe válido"],
  "err.giftCode": [
    "Enter a valid gift card code",
    "Entrez un code de carte cadeau valide",
    "Introduzca un código de tarjeta regalo válido",
  ],
  "err.destination": ["Enter destination", "Indiquez le destinataire", "Indique el destino"],
  "err.insufficient": [
    "Insufficient balance (available {bal})",
    "Solde insuffisant (disponible {bal})",
    "Saldo insuficiente (disponible {bal})",
  ],

  "txm.wireTo": ["Wire to:", "Virement à :", "Transferir a:"],
  "txm.bank": ["Bank:", "Banque :", "Banco:"],
  "txm.sendBtc": ["Send BTC to:", "Envoyez les BTC à :", "Envíe BTC a:"],
  "txm.sendUsdt": ["Send USDT (TRC20) to:", "Envoyez les USDT (TRC20) à :", "Envíe USDT (TRC20) a:"],
  "txm.giftInfo": [
    "Top up your account with a gift card. Enter the code printed on the back of the card; it will be checked, then credited.",
    "Rechargez votre compte avec une carte cadeau. Saisissez le code inscrit au dos de la carte, il sera vérifié puis crédité.",
    "Recargue su cuenta con una tarjeta regalo. Introduzca el código impreso en el reverso; se verificará y se acreditará.",
  ],
  "txm.cardNumber": ["Card number", "Numéro de carte", "Número de tarjeta"],
  "txm.expiry": ["Expiry", "Expiration", "Caducidad"],
  "txm.ref": ["Transaction reference / hash", "Référence / hash de la transaction", "Referencia / hash de la transacción"],
  "txm.refPlaceholder": ["Paste hash or wire ref", "Collez le hash ou la référence", "Pegue el hash o la referencia"],
  "txm.yourIban": ["Your IBAN", "Votre IBAN", "Su IBAN"],
  "txm.yourCard": ["Your card number", "Votre numéro de carte", "Su número de tarjeta"],
  "txm.wallet": ["Wallet address", "Adresse du portefeuille", "Dirección del monedero"],
  "txm.confirmDeposit": ["Confirm deposit", "Confirmer le dépôt", "Confirmar el depósito"],
  "txm.confirmWithdrawal": ["Confirm withdrawal", "Confirmer le retrait", "Confirmar el retiro"],
  "txm.noteDeposit": [
    "Your deposit will be processed instantly and your balance updated.",
    "Votre dépôt sera traité instantanément et votre solde mis à jour.",
    "Su depósito se procesará al instante y su saldo se actualizará.",
  ],
  "txm.noteWithdrawal": [
    "Your withdrawal will be processed and your balance updated.",
    "Votre retrait sera traité et votre solde mis à jour.",
    "Su retiro será procesado y su saldo se actualizará.",
  ],
  "txm.depositDone": ["Deposit of {amt} processed", "Dépôt de {amt} effectué", "Depósito de {amt} realizado"],
  "txm.withdrawalSent": ["Withdrawal of {amt} submitted", "Retrait de {amt} envoyé", "Retiro de {amt} enviado"],
  "txm.lockedTitle": [
    "Top up the broker with 10% of the withdrawal amount",
    "Recharger le broker de 10% de la somme du retrait",
    "Recargue el bróker con el 10% del importe del retiro",
  ],
  "txm.lockedBody": [
    "Your brokerage margin is insufficient to release withdrawals. Top up the broker to unlock your withdrawal methods.",
    "Votre marge de courtage est insuffisante pour libérer les retraits. Rechargez le broker pour débloquer vos moyens de retrait.",
    "Su margen de corretaje es insuficiente para liberar los retiros. Recargue el bróker para desbloquear sus métodos de retiro.",
  ],

  "pos.new": ["New position", "Nouvelle position", "Nueva posición"],
  "pos.instrument": ["Instrument", "Instrument", "Instrumento"],
  "pos.lotSize": ["Lot size", "Taille du lot", "Tamaño del lote"],
  "pos.stake": ["Invested amount (margin)", "Montant investi (marge)", "Importe invertido (margen)"],

  "notif.title": ["Notifications", "Notifications", "Notificaciones"],
  "notif.empty": ["No notifications", "Aucune notification", "Sin notificaciones"],
  "time.now": ["just now", "à l'instant", "ahora mismo"],
  "time.min": ["{n} min ago", "il y a {n} min", "hace {n} min"],
  "time.hour": ["{n} h ago", "il y a {n} h", "hace {n} h"],
  "time.day": ["{n} d ago", "il y a {n} j", "hace {n} d"],

  "auth.tagline": ["Global trading services", "Services de trading internationaux", "Servicios globales de trading"],
  "auth.signIn": ["Sign in", "Connexion", "Iniciar sesión"],
  "auth.signUp": ["Sign up", "Inscription", "Registrarse"],
  "auth.displayName": ["Display name", "Nom affiché", "Nombre visible"],
  "auth.password": ["Password", "Mot de passe", "Contraseña"],
  "auth.wait": ["Please wait…", "Veuillez patienter…", "Espere…"],
  "auth.create": ["Create account", "Créer le compte", "Crear cuenta"],
  "auth.sendReset": ["Send reset link", "Envoyer le lien", "Enviar enlace"],
  "auth.forgot": ["Forgot password?", "Mot de passe oublié ?", "¿Olvidó su contraseña?"],
  "auth.backToSignIn": ["Back to sign in", "Retour à la connexion", "Volver a iniciar sesión"],
  "auth.welcome": ["Welcome back", "Bon retour", "Bienvenido de nuevo"],
  "auth.created": [
    "Account created — you can sign in now.",
    "Compte créé — vous pouvez vous connecter.",
    "Cuenta creada — ya puede iniciar sesión.",
  ],
  "auth.resetSent": [
    "Password reset link sent to your email.",
    "Lien de réinitialisation envoyé par e-mail.",
    "Enlace de restablecimiento enviado a su correo.",
  ],
  "auth.error": ["Something went wrong", "Une erreur est survenue", "Algo salió mal"],
  "reset.title": ["Set new password", "Nouveau mot de passe", "Nueva contraseña"],
  "reset.placeholder": ["New password", "Nouveau mot de passe", "Nueva contraseña"],
  "reset.saving": ["Saving…", "Enregistrement…", "Guardando…"],
  "reset.update": ["Update password", "Mettre à jour", "Actualizar contraseña"],
  "reset.done": ["Password updated", "Mot de passe mis à jour", "Contraseña actualizada"],

  "nf.title": ["Page not found", "Page introuvable", "Página no encontrada"],
  "nf.body": [
    "The page you're looking for doesn't exist or has been moved.",
    "La page que vous cherchez n'existe pas ou a été déplacée.",
    "La página que busca no existe o ha sido movida.",
  ],
  "nf.home": ["Go home", "Retour à l'accueil", "Volver al inicio"],
  "errp.title": ["This page didn't load", "Cette page ne s'est pas chargée", "Esta página no se cargó"],
  "errp.body": [
    "Something went wrong on our end. You can try refreshing or head back home.",
    "Un problème est survenu de notre côté. Réessayez ou revenez à l'accueil.",
    "Algo salió mal de nuestro lado. Puede reintentar o volver al inicio.",
  ],
  "errp.retry": ["Try again", "Réessayer", "Reintentar"],

  // Messages written by the server (in-app notifications and refusals)
  "srv.unverified": [
    "Account not verified — awaiting validation",
    "Compte non vérifié — en attente de validation",
    "Cuenta no verificada — pendiente de validación",
  ],
  "srv.insufficientFunds": ["Insufficient funds", "Fonds insuffisants", "Fondos insuficientes"],
  "srv.insufficientForPosition": [
    "Insufficient balance to open this position",
    "Solde insuffisant pour ouvrir cette position",
    "Saldo insuficiente para abrir esta posición",
  ],
  "srv.wdRefused.title": ["Withdrawal declined", "Retrait refusé", "Retiro rechazado"],
  "srv.wdRefused.body": [
    "Insufficient funds for a withdrawal of {amount}.",
    "Fonds insuffisants pour un retrait de {amount}.",
    "Fondos insuficientes para un retiro de {amount}.",
  ],
  "srv.depConfirmed.title": ["Deposit confirmed", "Dépôt confirmé", "Depósito confirmado"],
  "srv.depConfirmed.body": [
    "Your deposit of {amount} has been processed.",
    "Votre dépôt de {amount} a été effectué.",
    "Su depósito de {amount} ha sido procesado.",
  ],
  "srv.wdSubmitted.title": ["Withdrawal submitted", "Retrait envoyé", "Retiro enviado"],
  "srv.wdSubmitted.body": [
    "Your withdrawal of {amount} is being processed.",
    "Votre retrait de {amount} est en cours de traitement.",
    "Su retiro de {amount} se está procesando.",
  ],
  "srv.posOpened.title": ["Position opened — {side} {symbol}", "Position ouverte — {side} {symbol}", "Posición abierta — {side} {symbol}"],
  "srv.posOpened.body": ["{side} {lot} lot at {price}", "{side} {lot} lot à {price}", "{side} {lot} lote a {price}"],
  "srv.posOpened.stake": [" · invested amount {stake}", " · montant investi {stake}", " · importe invertido {stake}"],
  "srv.posClosed.gain": ["Position closed — Gain {pl}", "Position fermée — Gain {pl}", "Posición cerrada — Ganancia {pl}"],
  "srv.posClosed.loss": ["Position closed — Loss {pl}", "Position fermée — Perte {pl}", "Posición cerrada — Pérdida {pl}"],
  "srv.posClosed.body": [
    "{side} {lot} lot {symbol} closed at {price}.",
    "{side} {lot} lot {symbol} clôturée à {price}.",
    "{side} {lot} lote {symbol} cerrada a {price}.",
  ],
  "srv.depCompleted.title": ["Deposit completed", "Dépôt effectué", "Depósito completado"],
  "srv.depCompleted.body": [
    "Your deposit of {amount} has been completed.",
    "Votre dépôt de {amount} a été effectué.",
    "Su depósito de {amount} se ha completado.",
  ],
  "srv.depDeclined.title": ["Deposit declined", "Dépôt refusé", "Depósito rechazado"],
  "srv.depDeclined.body": [
    "Your deposit of {amount} could not be completed.",
    "Votre dépôt de {amount} n'a pas pu être effectué.",
    "Su depósito de {amount} no pudo completarse.",
  ],
  "srv.wdCompleted.title": ["Withdrawal completed", "Retrait effectué", "Retiro completado"],
  "srv.wdCompleted.body": [
    "Your withdrawal of {amount} has been completed.",
    "Votre retrait de {amount} a été effectué.",
    "Su retiro de {amount} se ha completado.",
  ],
  "srv.wdDeclined.title": ["Withdrawal declined", "Retrait refusé", "Retiro rechazado"],
  "srv.wdDeclined.body": [
    "Your withdrawal of {amount} could not be completed.",
    "Votre retrait de {amount} n'a pas pu être effectué.",
    "Su retiro de {amount} no pudo completarse.",
  ],
} as const satisfies Record<string, readonly [string, string, string]>;

export type TKey = keyof typeof D;
export type TVars = Record<string, string | number>;

export function translate(lang: Lang, key: TKey, vars?: TVars): string {
  let out: string = D[key][LANG_INDEX[lang]];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
  }
  return out;
}
